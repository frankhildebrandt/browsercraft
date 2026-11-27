# Würfelwild

Eine eigenständige Voxel-Sandbox für den Desktopbrowser. Erkunde eine generierte Insel, trage Gelände ab und baue mit echten, kollidierbaren Blöcken. Im Adminmenü stehen 26 quadratische und rechteckige Inselmaße bis 10.000 × 10.000 Blöcke zur Auswahl. Die Maße geben zuerst die Ost-West- und dann die Nord-Süd-Ausdehnung an. Neue und entdeckte Inseln können per Seed eines der 20 regionalen Formate erhalten. Die Bauhöhe reicht von Y=−300 bis Y=1023. Strände gehen in einen Meeresboden über, der auf offener See bis zum Grundgestein bei Y=−300 abfällt. Mit **Q** tauchst du ab. Innerhalb der Baufläche kannst du auf dem Meeresboden bauen.

## Lokal starten

Vorausgesetzt sind Node.js 24 LTS, npm und Rust ab 1.88 auf macOS oder Linux. Die ebenfalls unterstützten Node-Versionen stehen in `package.json`. Der Browser-Client funktioniert weiterhin plattformübergreifend.

```sh
npm ci
npm run multiplayer
```

Öffne [die lokale Spielseite](http://127.0.0.1:4180/) in einem Desktopbrowser mit WebGL2 und Web-Worker-Unterstützung. Auch wenn du allein spielst, erstellt und speichert der Spielserver die Insel. Rust öffnet den öffentlichen Port und startet die Node-Spielsimulation lokal. `npm run dev` startet zusätzlich Vite mit Hot Reload und leitet die Spiel-API und WebSockets an Rust weiter.

Beim Öffnen zeigt Würfelwild einen Pixelart-Ladescreen. Die Startansicht wechselt etwa alle 15 Sekunden zu einer neuen zufälligen Vorschauinsel. Die Kamera blickt vom Land, von der Küste oder vom Meer aus auf geladene Detail-Chunks. Tageszeit, Wetter und Himmelsereignisse variieren. Die nächste Ansicht wird im Hintergrund vorbereitet.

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
```

Die Bilder liegen unter `artifacts/scenes/<szenenname>/`. Die zugehörige `scene.json` enthält Seed, Chunkbereich, Parameter, Kameras, Messwerte und die tatsächlich aufgenommenen Bilder. `--out <ordner>` hält Varianten getrennt. Mit `--size 1280x720` setzt du die Auflösung. Pro Aufruf teilen sich alle Kameras Texturen und Chunkmeshes.

Auf macOS nutzt die Aufnahme das System-WebKit in einer unsichtbaren Ansicht. Der erste Aufruf kompiliert den kleinen Helfer mit den Xcode Command Line Tools. Als zweiter Aufnahmeweg lässt sich ein vorhandenes Chromium Headless über `WUERFELWILD_CHROMIUM` angeben. `--check` führt die Szene und ihre Sollwertprüfungen direkt in Node.js aus. Eine Abweichung liefert Exitcode 1. Im Aufnahmemodus bleiben die Bilder der Abweichung zur Diagnose erhalten.

Eine neue Datei `scenes/<name>.ts` mit einem Standardexport aus `defineScene` genügt. `npm run scene -- --list` findet sie automatisch. Der Torbogen zeigt die parametrische Bauweise, die Eisrinne einen nachgestellten Abbau mit Wasserphysik. [Torbogen](scenes/torbogen.ts) · [Prefab des Torbogens](scenes/prefabs/stone-arch.ts) · [Frostfjord](scenes/frostfjord.ts)

## Leistungsmessung

Der Benchmark fliegt die Ansichten einer Szene als Kamerafahrt ab und misst jedes Grafikprofil im Spielrenderer der Szenenwerkstatt. Die Standardszene `messflug` führt über Morgenbucht vom Steg über die Stille Wache den Hang hinauf auf einen Kamm mit Blick aufs Meer. Mit `route=stand` bleibt die Kamera am Steg stehen.

```sh
npm run bench
npm run bench -- --set route=stand --profile normal,ultra
npm run bench -- --frames 960 --compare artifacts/bench/<früherer-lauf>.json
```

Vor der Messung fliegt der Benchmark die Route einmal ungemessen ab und wartet am Start, bis die Fernlandschaft installiert ist. Danach misst er jeden Frame zweimal: die CPU-Zeit bis zur Übergabe an WebGL und die Gesamtzeit, bis die GPU fertig ist. Wetteruhr und Tageszeit laufen wie im Spiel mit 60 Hz weiter. Die Tabelle zeigt Mittelwert, p50, p95, p99 und Maximum, dazu Draw Calls, Dreiecke sowie Schatten- und Spiegelungspässe pro Sekunde. Darunter folgen Draw Calls und Dreiecke je Spiegelpass und die CPU-Zeit jeder Renderphase. Jeder Lauf landet mit Commit und Einzelwerten unter `artifacts/bench/`. `--compare` zeigt die Änderung gegenüber einem früheren Lauf in Prozent.

WebKit rundet Zeitstempel auf eine Millisekunde. Der Mittelwert ist deshalb die genaueste Größe. Das Warten auf die GPU reiht CPU- und GPU-Arbeit hintereinander, sodass die Werte über der Framezeit im laufenden Spiel liegen. Für Vergleiche zwischen zwei Ständen bleiben sie aussagekräftig. Chunk-Streaming und Worker misst der Benchmark nicht, denn die Szene lädt alle Spalten vorab. Zwischen zwei Läufen schwanken die Mittelwerte auf einem Apple M5 Pro um bis zu 15 Prozent. Vergleiche daher mehrere abwechselnde Läufe. Der Chromium-Weg nutzt SwiftShader und misst damit Software-Rendering. [Messflug](scenes/messflug.ts) · [Messschleife](tools/bench/measure.ts)

## Charaktereditor

Wähle **Figur bearbeiten** auf der Startansicht oder in der Mehrspieler-Lobby. Im Spiel erreichst du den Editor über **Esc → Charaktereditor öffnen**. Wähle aus 16 Völkern und passe Geschlecht, Größe, Körperbau, Gesicht, Haare und Farben an. Unter **Gesichtsausdruck** gibt es sechs Vorlagen von freundlich über grimmig bis zornig. Augenform und Mund bleiben separat einstellbar. **Geschlecht** verändert unter anderem Schultern, Taille, Becken und Kiefer. Bei gehörnten Völkern und Völkern mit Hauern ändert sich auch deren Form. In der Vorschau kannst du die Figur drehen und das Gesicht vergrößern. Runa, Taro und Mira findest du unter **Klassische Figuren**.

Unter **Bewegung** kannst du acht Animationen abspielen, vom Stand bis zum Rudern. Alle 16 Völker haben für beide Geschlechter eigene Bewegungsprofile. Felsgeborene setzen die Füße lange auf, Dorngänger heben ihre Hufe federnd an und Korallenleute schwimmen mit gleichzeitigen Armzügen. Deine Figur nutzt dasselbe Bewegungsprofil im Spiel und in der Mehrspieleransicht.

Unter **Kleidung & Rüstung** kannst du vierzehn Plätze einzeln belegen und 109 Kleidungs- und Rüstungsformen kombinieren. Jedes Stück hat ein Pixelmuster und drei getrennte Farben. Brustharnische haben eine vorstehende Mittelrippe, Lamellenwesten überlappende Platten. Helme, Schulterstücke, Panzerhandschuhe, Knie- und Rückenplatten haben eigene räumliche Formen. In der Ego-Ansicht siehst du die Ausrüstung an der rechten Hand und am rechten Unterarm. Bei 32 Farben pro Kanal bieten allein die Farben eines voll belegten Outfits 32⁴² = 2²¹⁰ Kombinationen. Zehn Biom-Outfits liefern passende Startausrüstung, etwa Winterfell für Reifgrat, Bastgeflecht für die Flutgärten und Platten für Rotbruch. Kleidung und Rüstung bestimmen das Aussehen der Figur, auch beim Rudern und in der Drittpersonansicht.

Die Form der Rüstung folgt dem gewählten Volk. Die Korallenleute tragen gewölbte Muschelplatten, die Grabwache trägt Rippenbögen und die Felsgeborenen tragen versetzte Steinplatten. Jedes Volk hat vier Heimatsets für Alltag, leichte Ausrüstung, Lamellen und schwere Rüstung. Wähle eines unter **Heimatset** und klicke **Heimatset anlegen**. Unter **Kopf** findest du dreizehn Formen von der Wetterkapuze und Lederhaube bis zum Spangen-, Visier- und Kammhelm. Das hochgeklappte Visier ist unter **Visierhelm (offen)** wählbar. Die Heimatsets kombinieren diese Kopfbedeckungen passend zu ihrer Ausrüstung. Unter **Linke Schulter** und **Rechte Schulter** kannst du vom Charakter aus gesehen je eine von dreizehn Formen wählen, getrennt färben oder eine Seite freilassen. Handgelenke, Handschuhe, Beinrüstung und Stiefel lassen sich ebenfalls links und rechts getrennt einstellen. Beim Import von WW1- und WW2-Codes verteilt der Editor gemeinsam gespeicherte Ausrüstung auf beide Seiten und übernimmt vorhandene asymmetrische Schultern. Die angezeigten Biome markieren deine aktuelle Insel, wenn sie dazugehört. Anschließend kannst du jedes Stück, Muster und jede Farbe einzeln anpassen. **Detail** vergrößert den gerade ausgewählten Ausrüstungsplatz in der 3D-Vorschau. Biom-Outfits für Reisen wählst du weiterhin über **Biom-Outfit**.

Unter **Grundkleidung** kannst du Unterhemd und Hose getrennt färben. **Vorschau ohne Ausrüstung** blendet die äußeren Schichten vorübergehend aus. Die Farben bleiben beim Anlegen eines Heimatsets oder Biom-Outfits erhalten. Charaktercodes mit gefärbter Grundkleidung und automatischen Augenbrauen beginnen mit `ww4-`. Bestehende Codes übernehmen die ursprünglichen Standardfarben.

Unter **Augenbrauen** kannst du zwischen **Automatisch** und fünf festen Formen wählen. Eine feste Form bleibt beim Wechsel des Gesichtsausdrucks erhalten. Charaktercodes mit fester Brauenform beginnen mit `ww5-`.

Mit **Figur übernehmen** speicherst du deine Wahl. Gäste speichern die Figurenauswahl im Browser. Bei WatchYT trägt das Konto die Mehrspielerfigur über Inseln und Sitzungen hinweg. Unter **Charaktercode** kannst du eigene Figuren kopieren und in den Editor importieren.

## Mehrspieler

```sh
npm run multiplayer
```

Wähle auf der Startseite einen Spielernamen und eine Figur und klicke **Beitreten**. Gäste betreten die gemeinsame Startinsel. WatchYT-Spieler kehren auf ihre zuletzt besuchte Insel zurück, sofern sie noch existiert. Beim ersten Beitritt auf einem leeren Server wird eine Survival-Startinsel angelegt. Für Mitspieler im LAN starte mit `HOST=0.0.0.0 npm run multiplayer` und teile die LAN-Adresse mit Port 4180. Bestehende Einladungslinks führen direkt zur Zielinsel. [Lokale Spielseite](http://127.0.0.1:4180/)

Neu angelegte oder entdeckte Inseln erhalten automatisch einen freien Kurznamen wie **Falkenbucht** oder **Schattenhain**. Bei vergebenen Wunschnamen vergibt der Server einen eindeutigen Zusatz wie **Falkenbucht · K7M4**. Die Zusätze unterstützen einen 128-Bit-Namensraum und wachsen bei Überschneidungen. Der Name wird im Inselspielstand gespeichert. Bei bereits bestehenden doppelten Namen behält eine Insel den bisherigen Namen. Die anderen erhalten je einen Zusatz.

Bis zu acht Personen teilen eine Raumwelt. Im Survival sammelt jede Person für ihr eigenes Inventar und kann gemeinsame Werkbänke benutzen. Nur die Person, deren Abbau zuerst abgeschlossen ist, erhält den Rohstoff. Beim Setzen wird ein Block verbraucht. Das offene Meer kostet wie im Einzelspieler Leben. Nach dem Ertrinken behältst du dein Inventar. Mitspieler sehen deine Figur und deinen Spielernamen.

Blöcke, Feuer und Tageszeit gehören dem Raum. **Esc** pausiert die eigene Steuerung und setzt sie wieder fort. Die Raumwelt läuft weiter, solange jemand verbunden ist. Der Server speichert Welten und Survival-Rucksäcke in `.multiplayer/`. Beim Wiederbeitritt mit demselben Browserprofil und Spielernamen erhältst du deinen Rucksack zurück. `PORT` und `WUERFELWILD_DATA` können Serverport und Speicherordner ändern.

### Mehrspielerwelten in S3 sichern

Ohne S3-Konfiguration arbeitet der Server mit seinem lokalen Speicherverzeichnis. Mit `WUERFELWILD_S3_BUCKET` sichert er Mehrspielerwelten, Survival-Inventare und WatchYT-Charakterprofile zusätzlich in einem privaten S3-Bucket. Bestehende lokale Spielstände werden dabei übernommen. Mit einem leeren Datenverzeichnis stellt der Server die gesicherten Inseln aus dem Bucket wieder her.

| Einstellung | Bedeutung |
| --- | --- |
| `WUERFELWILD_S3_BUCKET` | Name des privaten Buckets |
| `WUERFELWILD_S3_ENDPOINT` | Eigener Endpoint für kompatible Dienste wie RustFS. Ohne Angabe nutzt das SDK AWS S3. |
| `WUERFELWILD_S3_PREFIX` | Pfad im Bucket. Standard ist `wuerfelwild/v1`. |
| `AWS_REGION` | Standard ist `us-east-1`. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, optional `AWS_SESSION_TOKEN` | Zugangsdaten aus der Umgebung oder einer vom AWS SDK unterstützten Identität |

Der Server benötigt Zugriff zum Auflisten, Lesen und Schreiben der eigenen Objekte. Betreibe pro Kombination aus Bucket und Präfix eine schreibende Instanz mit dauerhaftem lokalem Datenverzeichnis. Bei einem Ausfall während des Spiels bleiben neue Stände lokal unter `.s3-pending/` erhalten und werden bei der nächsten Sicherungsrunde erneut übertragen. Beim Start mit konfiguriertem S3 prüft der Server den Bucket, bevor er Beitritte annimmt. Wenn zwei unterschiedliche bestehende Kopien denselben Schlüssel verwenden, bricht er den Start ab und bewahrt beide.

## Zwischen Inseln reisen

Jede Insel hat einen unzerstörbaren Bootssteg an der Südküste. Im Einzel- und Mehrspieler zeigt der Richtungspfeil zum Anleger. Drücke dort **T**, um die Weltkarte zu öffnen. Verschiebe die Karte durch Ziehen oder mit den Pfeiltasten und zoome mit dem Mausrad oder **+/−**. **Gesamtes Netz** zeigt die bereits entdeckten Inseln und ihre Verbindungen. **Aktuelle Insel** bringt dich zurück zum Anleger. Jede bekannte Insel innerhalb des äußeren Kreises von 660 Metern ist direkt per Klick oder über **Ablegen** in der Liste erreichbar. Weiter entfernte Ziele erreichst du über Zwischenstopps.

Klicke auf das Meer, um einen Kurs in Grad zu wählen. Die Karte zeichnet ab der aktuellen Insel eine gestrichelte Kurslinie und einen 440 Meter breiten Suchstreifen. Bestätige die Abfahrt mit **Erkunden**. Auf der Suchfahrt hebt sich die Kamera und schwenkt über den Horizont. Die Fundchance liegt bei 65 Prozent. Bei Erfolg erscheint eine neue Survival-Insel an einem freien Ort im Streifen. Jede Insel innerhalb der Bootsreichweite von 660 Metern gehört danach zu den direkten Zielen. Bei einer erfolglosen Fahrt kehrst du zum Ausgangssteg zurück. Auf der Anfahrt gibt der Dunst die Küste frei, und die Kamera richtet sich auf die Silhouette der Insel. Die Überfahrt dauert je nach Entfernung 30 bis 90 Sekunden. Mit **Überfahrt überspringen** geht es direkt weiter, sobald der Bootssteg geladen ist.

Der Seed bestimmt Landfläche, Küstenform und den Bootssteg. Jede Insel hat einen Hafen mit eigener Plattformform und wechselnden Materialien. Am Zugang stehen Rundbögen, Giebeltore, Tore mit Doppelbalken, Arkaden oder Wachtürme. Manche Anleger tragen Möwen oder Laternenfiguren auf Sockeln. Der Anlegebereich und die Fahrrinne sind vor Bebauung geschützt. Die Durchgänge lassen Platz über den Spielfiguren, und am Spawn bleibt der Deckbereich nach oben frei.

Der Generator wählt aus 398 Entwürfen für Bauwerke und natürliche Fundorte. Er kann eine Insel unberührt lassen, einen einzelnen Fundort platzieren, mehrere Fundorte verstreuen oder weite Teile erschließen. Auf einer unberührten Insel bleibt der Bootssteg als Zugang erhalten. Starte am Steg eine Expedition oder wähle beim Zurücksetzen in der **Inselverwaltung** die gewünschte **Fundortdichte**. Die Seed-Endungen `~wild`, `~vereinzelt`, `~normal` und `~reich` funktionieren auch beim direkten Erstellen einer Welt. [Prefab-Verzeichnis](src/world/prefabs/island/definitions)

In den Flutgärten kannst du zu Perlenhöfen tauchen. Auf Windnadeln und im Nordwerk führen Ausflüge zu Wetterwarten und Speichern. Im Dämmerhain wachsen Glutsporlinge zwischen alten Pfaden, in der Wurzelwildnis führen Holzstufen zu erhöhten Plattformen. Die 13 neuen Biome bringen regionale Nahrung, Materialien und Bauweisen mit. Sonnenlinsen, Perlennester und Kobaltfahnen lassen sich von Hand bergen. Aus den Funden entstehen an der Werkbank neue Linsen, Flutmosaik und Sturmkupferblech. [Expeditionsszene](scenes/expeditionsfund.ts)

Der **versunkene Perlenhof** in den Flutgärten hat zwei Tauchgänge als Zugänge und je nach Seed zwei bis vier Riffkammern. Eine Leuchtmuschel öffnet sich beim Benutzen und gibt ihre Perle beim Sammeln frei. Hinter dem Steintor im Bergungslager steht eine gefüllte Kiste. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `flutgarten:Expedition 0~reich`. [Perlenhof-Prüfszene](scenes/perlenhof.ts)

In der **Hafermark** führt ein Wanderweg zum Wegbauernhof. In der Kornmühle kannst du Windkorn am Mahlstein zu Mehl verarbeiten. Mit Kohle bäckst du im Backhaus daraus einen Laib zum Aufstellen. Die Kornkammer und der Mühlenboden haben gefüllte Kisten. Die Seeds `hafermark:Expedition 0~reich` und `hafermark:Expedition 3~reich` zeigen unterschiedliche Hofgrößen auf einem **1.024 × 1.024** großen **Oval**. [Wegbauernhof-Prüfszene](scenes/wegbauernhof.ts)

Im **Glaswerk der Basaltwüste** findest du je nach Seed drei bis fünf Werkstätten. In der Schmelzhalle öffnet der Glutablass den Kanal zum Auffangbecken. Von den Seitengängen siehst du die Lava durch klares oder kupferfarbenes Basaltsichtglas. Rohstofflager und Kühlkammer enthalten Material zum Bauen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `basaltwueste:Glaswerk 0~reich`. [Glaswerk-Prüfszene](scenes/glaswerk.ts)

Der **Bogenmarkt der Kupfergärten** hat vier bis acht Ladenkammern und zwei Höfe. Die Mosaikgasse führt unter einer kupfergedeckten Kuppel hindurch. An der Handelswaage tauschst du Kupfer gegen Stoff, Sichtglas oder Laternen. Die Stoff- und Glashändler haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `kupferarkaden:Expedition 0~reich`. [Bogenmarkt-Prüfszene](scenes/bogenmarkt.ts)

In der **Terrassenherberge** führen Treppen durch zwei bis vier gestaffelte Höfe. Teehalle und verglaster Pflanzengarten enthalten gefüllte Truhen. Am oberen Becken lässt sich der Quellstein ein- und ausschalten. Er lässt dort Dampf aufsteigen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `nebelterrassen:Expedition 0~reich`. [Terrassenherberge-Prüfszene](scenes/terrassenherberge.ts)

Die **Reifgrat-Signalwacht** hat bis zu vier Messgeschosse und mehrere Schutzhütten. Oben in der verglasten Galerie zeigt das Wetterglas beim Benutzen das aktuelle Wetter, die Windstärke und den nächsten Wetterabschnitt. Vorratsraum und Messgalerie enthalten gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `reifgrat:Expedition 5~reich`. [Reifgrat-Prüfszene](scenes/reifgratwarte.ts)

Im **Lichterhain des Dämmerhains** führt der Sporenweiser zur Saatkammer. Benutze ihn, um den leuchtenden Spuren an den Wurzelwegen zu folgen. Je nach Seed findest du zwei bis vier überdachte Lichtungen. Saatkammer und Pilzlaube haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `daemmerhain:Expedition 0~reich`. [Lichterhain-Prüfszene](scenes/lichterhain.ts)

Die **Villa mit Mosaikhof** kann in verschiedenen Biomen stehen. In ihrem Säulenhof zeigt ein Bodenbild je nach Seed einen Reiher, einen Fisch oder ein Sonnenrad. Benutze einzelne Staubplatten, um die Farbe darunter freizulegen. Speisesaal und Archiv enthalten Fundtruhen. Die Beispiele `temperate:Mosaikhof 11~reich` und `mediterran:Mosaikhof 2~reich` nutzen **Oval** und **1.024 × 1.024 Blöcke**. [Mosaikvilla-Prüfszene](scenes/mosaikvilla.ts)

Der **Salzsiederhof** hat vier bis sechs abgesenkte Becken und zwei unabhängige Zuläufe. Öffne einen Soleverteiler, um nur die zugehörige Rinne zu füllen. Vorrats- und Filterhütte haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `salzpfanne:Salzsieder 0~reich`. [Salzsiederhof-Prüfszene](scenes/salzsiederhof.ts)

Das **Terrassenlager der Rotkante** hat zwei bis vier Felskammern mit farbigen Fenstern und zwei Fundtruhen. Bediene die Winde, um den Klappsteg über die Schlucht auszulegen. Eine Leiter führt vom Schluchtboden zurück zum Lager. Die Beispiele nutzen **Oval**, **1.024 × 1.024 Blöcke** und `tafelkrone:Rotkante 0~reich` oder `tafelkrone:Rotkante 5~reich`. [Rotkante-Prüfszene](scenes/rotkante.ts)

In der **Weißen Leinwandstation** führt eine breite Treppe zu zwei bis vier Werkstätten unterhalb des Eingangs. Die Sonnensegelwinde zieht das Segel und den Vorhang zum Stoffarchiv ein. Dadurch fällt Licht auf den Zugang und die Fundtruhe wird erreichbar. Gefaltete und gespannte Leinwand lassen sich mit der Winde umschalten. Die Beispiele nutzen **Oval**, **1.024 × 1.024 Blöcke** und `gipsduenen:Segelhof 10~reich` oder `gipsduenen:Segelhof 13~reich`. [Leinwandstation-Prüfszene](scenes/leinwandstation.ts)

Die **Gipfelwarte** kann in mehreren Biomen erscheinen. Ihre Beobachtungskuppel steht über einem Hof mit zwei bis vier Fachräumen. Bediene die Kuppelkurbel, um den Himmel über dem Teleskop freizugeben. In der Kartenstube und beim Instrument stehen gefüllte Fundtruhen. Die Beispiele nutzen **Oval**, **768 × 768 Blöcke** und `alpen:Himmelskuppel 34~reich` oder `marmorkarst:Himmelskuppel 5~reich`. [Gipfelwarte-Prüfszene](scenes/gipfelwarte.ts)

Im **Klanghof am Mondsee** zeigen helle Platten im Bodenbild, welche zwei Klangschalen gestimmt werden müssen. Gestimmte Schalen leuchten. Der Klangweiser öffnet dann die Fundkammer. Eine zweite gefüllte Truhe steht im Lesepavillon. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `mondseen:Klanghof 3~reich`. [Klanghof-Prüfszene](scenes/klanghof.ts)

Der **Feldbrunnen** hat einen gemauerten Schacht mit Wasser am Grund und einer Leiter. Beim **Wanderertrog** liegt das Wasser in einer flachen, länglichen Tränke. Die Rastbank kann offen, unter einer Laube oder hinter einem Windschutz stehen. In der Vorratskiste findest du einen Krug, Stäbe und eine Laterne. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `steppe:Wasserstelle 4~reich` und `temperate:Wasserstelle 12~reich`. [Wasserstellen-Prüfszene](scenes/wasserstellen.ts)

Der **Waldschuppen** hält den Holzvorrat unter einem Pult- oder Giebeldach trocken. Auf der anderen Seite steht eine Werkbank. Beim **Köhlerunterstand** liegen ein oder zwei Meiler auf derselben Arbeitsebene wie der Unterstand. In der Kiste liegen Kohle, Feuerstein und Stäbe. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `temperate:Waldarbeit 4~reich` und `temperate:Waldarbeit 30~reich`. [Waldarbeit-Prüfszene](scenes/waldarbeit.ts)

Das **Waldbrückchen** führt über einen Wasserlauf, eine Kiesrinne oder ein Moosbett. Der **Steg über die Farne** läuft gerade oder mit einem seitlichen Versatz über feuchten Grund mit ein oder zwei flachen Wasserstellen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `nebelwald:Walduebergang 3~reich` und `nebelwald:Walduebergang 23~reich`. [Waldübergänge-Prüfszene](scenes/walduebergaenge.ts)

Im **Wanderergärtchen** wechseln Beetplan, Umfriedung und Pflegezustand. Die **Kräuterterrasse** hat zwei oder drei Ebenen mit einem mittigen oder seitlichen Treppenaufgang. In beiden Gärten lässt sich die Pflanze des jeweiligen Bioms ernten. In der Vorratskiste liegen Werkzeug und Ernte. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `temperate:Gartenecke 27~reich` und `temperate:Gartenecke 22~reich`. [Weggärten-Prüfszene](scenes/weggarten.ts)

Im **Zeltlager am Wanderweg** stehen zwei bis vier begehbare Zelte auf abgestützten Holzböden. Ihr Platz, die Farbe der Plane und der Zustand wechseln mit dem Seed. In der Vorratskiste am Zugang liegt ein Feueranzünder. Damit lässt sich die Feuerstelle zwischen den Zelten benutzen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `steppe:Wanderlager 32~reich` und `temperate:Wanderlager 16~reich`. [Wanderlager-Prüfszene](scenes/wanderlager.ts)

Das **Biwak am Hang** hat eine offene Nische oder eine steinerne Windblende, ein bis zwei Liegeplätze und eine kleine Notvorratskiste. Das **Winterlager** hat eine Tür und eine Feuerstelle mit Kamin. Je nach Seed gibt es einen Windfang, zwei oder drei Liegeplätze und ein Dach aus Schiefer oder Kupfer. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `frostfjord:Bergschutzhütte 15~reich` und `frostfjord:Bergschutzhütte 4~reich`. [Berghütten-Prüfszene](scenes/bergschutzhutten.ts)

Auf der **Netztrocknerei** hängen Netze an zwei oder drei Gestellen. Sie lassen sich an der Werkbank herstellen und in zwei Richtungen aufhängen. Der **Schwemmholzschuppen** hat einen Anleger, einen Platz zum Sortieren und einen gedeckten Holzvorrat. Beide Arbeitsplätze haben eine Leiter vom Wasser und eine gefüllte Vorratskiste. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Pfahlwerk 0~reich` und `frostfjord:Pfahlwerk 14~reich`. [Küstenarbeit-Prüfszene](scenes/kuestenarbeit.ts)

Am **Perlenriff** verteilen sich zwei bis vier Muschelbänke in unterschiedlichen Riffplänen. Öffne eine Leuchtmuschel, um die Perle freizulegen. Der **Frachtsegler auf Grund** hat eine offene Bordseite, durch die man in den Laderaum schwimmen kann. Rumpfform, Bruchseite und Ladung wechseln mit dem Seed. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `suedsee:Tauchfund 0~reich` und `mediterran:Tauchfund 18~reich`. [Tauchfunde-Prüfszene](scenes/tauchfunde.ts)

An der **Kaimauer mit Treppe** führt eine gepflasterte Fläche vom Ufer zum Wasser. Breite, Treppenlage und Mauerwerk variieren mit dem Seed. In der Kiste liegen Seil und eine Laterne. Die **Steinschüttung am Watt** hat einen breiten, flachen Fuß und einen niedrigen Kamm. Sie kann gerade, seewärts gebogen oder mit zwei erhöhten Enden entstehen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Gezeitenwerk 96~reich` und `mediterran:Gezeitenwerk 12~reich`. [Gezeitenwerk-Prüfszene](scenes/gezeitenwerk.ts)

In der **Töpferstätte** stehen je nach Seed ein Kuppel- oder Flaschenofen und ein überdachter Arbeitsplatz mit Keramik. Der **Doppelte Ziegelofen** hat zwei nutzbare Brennkammern mit eigener, geteilter oder versetzter Anordnung. Hole Lehm und Kohle aus der Vorratskiste, um Terrakotta oder Ziegel zu brennen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Brennhof 18~reich` und `hafermark:Brennhof 18~reich`. [Brennhöfe-Prüfszene](scenes/brennhoefe.ts)

Beim **Bemoosten Windwurf** hat der umgestürzte Stamm eine Wurzelscheibe mit flacher Mulde dahinter. Je nach Seed wachsen Porlinge oder Leuchtmoos am Stamm. In der **Umgestürzten Hohlbuche** findet man einen offenen Stamm, erntereife Schleierleuchtlinge oder ein Wandererversteck mit Vorräten. Liegendes Totholz lässt sich mit der Axt bergen und in zwei Richtungen wieder platzieren. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `nebelwald:Totholz 35~reich` und `nebelwald:Totholz 8~reich`. [Totholz-Prüfszene](scenes/totholz.ts)

Das **Wurzelkloster** gruppiert drei bis fünf Räume um einen Kreuzgang. Größe, Grundriss, Baualter und Schäden variieren mit dem Seed. Die Kapelle hat farbige Spitzbogenfenster mit herstellbarem Bleiglas. In der Kräuterkammer gibt es eine Werkbank und Pilze. Hinter dem drehbaren Regal im Skriptorium liegt eine Archivkiste. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `wurzelwildnis:Wurzelkloster 127~reich` und `nebelwald:Wurzelkloster 146~reich`. [Wurzelkloster-Prüfszene](scenes/wurzelkloster.ts)

Die **Waldkapelle** ist ein kleiner Rastplatz am Wanderweg. Der Seed bestimmt Chor oder Vorhalle, Fensterfarbe und Dachzustand. Die Weggabe steht offen oder liegt in einer Nische, die man durch Benutzen des leuchtenden Dornsiegels freilegt. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `wurzelwildnis:Waldkapelle 14~reich` und `temperate:Waldkapelle 18~reich`. [Waldkapellen-Prüfszene](scenes/waldkapelle.ts)

In den **Sonnengeoden** stehen zwei bis vier Kristallkammern mit farbigen Fenstern entlang der Sonnenlinsengalerie. Aktivierst du das Sonnenlichtschloss über dem hinteren Durchgang, öffnet sich die Schatzkammer. Darin liegen Sonnenprismen, Leuchtkristalle und ein weiteres Schloss. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `sonnengeoden:Expedition 0~reich`. [Sonnenlinsengalerie-Prüfszene](scenes/sonnenlinsengalerie.ts)

Im **Sporendelta** steht das Sporenpfahlwerk auf erhöhten Stegen. Je nach Seed verzweigt sich der Hauptsteg oder führt in Schleifen um zwei bis vier überdachte Flügel. Im Pilzarchiv steht eine Kiste mit Taukappen und einer Sporenlaterne. Die Laterne streut violette Lichtpartikel und lässt sich an der Werkbank herstellen. [Expeditionsszene](scenes/expeditionsfund.ts)

Auf den **Donnerweiden** variiert der Windring zwischen Ellipse, Doppelring und offener Sichel. Unter den Steinen liegen zwei bis vier Wetterkammern. Die Windsammler über und unter der Erde leuchten bei stärkerem Wind heller. Hinter dem Steintor findest du Sturmnieten und einen Windsammler zum eigenen Bauen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `donnerweiden:Expedition 1~reich`. [Windring-Prüfszene](scenes/windring.ts)

In den **Alpen** führt der beschilderte Pfad zum Hangkloster mit farbigen Fenstern. Unter der Pilgerhalle liegen je nach Seed zwei bis vier Felskammern. Die Treppe liegt links oder rechts in der Halle. Hinter einem Steintor steht eine Kiste mit Silber und Leuchtkristallen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `alpen:Felskapelle 18~reich`. [Hangkloster-Prüfszene](scenes/hangkloster.ts)

Am Ufer kann ein **Lotsenhaus mit Küstenfeuer** stehen. Der Seed bestimmt die Seite des Turms, zwei bis vier Turmgeschosse und zwei bis drei Wachträume. Im Lager findest du eine Kiste mit Kupfer und einer Küstenlinse. Auf der Turmgalerie kannst du das Küstenfeuer ein- und ausschalten. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `suedsee:Küstenfeuer 16~reich`. [Lotsenhaus-Prüfszene](scenes/lotsenhaus.ts)

**Windklamm** ist ein Fjordbiom mit offenem Meerzugang, Felswänden, Lärchenwäldern und goldgrünen Hochweiden. Schnee bleibt meist den höchsten Flanken vorbehalten. In den Landebuchten kann eine Teerholzwerft stehen, hoch über dem Wasser eine Windwehr oder eine Signalwarte. Die Werft öffnet sich zum Wasser und hat je nach Seed eine oder zwei überdachte Hellingen mit hölzernen Rümpfen. Hinter der Halle liegen Werkraum, Taulager mit Vorratskiste und manchmal eine beheizbare Kammer. Mit etwas Glück findest du beim Tauchen den versunkenen Kettenkai. Fjordquader, Teerholzbohlen, Flechtbandsteine und Windlaternen sind an der Werkbank herstellbar. Für die gezeigte Insel wähle in der Inselverwaltung 1.024 × 1.024 Blöcke, die Form **Oval** und den Seed `windklamm:Kaltwasser~reich`. [Windklamm-Prüfszene](scenes/windklamm.ts)

**Rotbruch** ist eine rote Ödnis mit verzweigten Lavaspalten, kargen Tafelbergen und seltenen Akazien. Im Sammelmodus findest du Glutdornschoten, versteinerte Rippen und Farnabdrücke. Aus Narbenfels, Glasschutt, Schwefel und Obsidian fertigt die Werkbank Schlackenziegel, Brandgratreliefs und grün leuchtendes Schwefelglas. Die Expedition kann zur Schlackenfeste, zu Grünbrandöfen, zum Rippenfeld oder zur Gespaltenen Brandnadel führen. Eine Treppe führt ins Rippenfeld hinab. Tiefe, Gesteinsschichten, Stollen und Probennische ändern sich mit dem Seed. Hinter dem Steintor lagern gesammelte Proben. Eine Glutbrücke entsteht, wenn der Generator zwei begehbare Landungen über derselben Lavaspalte findet. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `rotbruch:Schlackentor 5~reich`. [Rotbruch-Prüfszene](scenes/rotbruch.ts)

**Nebelkrone** ist ein dunkles Inselmoor aus Grautorf, Grabschiefer und Bleichkies. Je nach Seed und Fundortdichte findest du die Schwebende Abtei, die Arkaden der Stille, eine Versunkene Gruft oder die Irrlichtwarte. Eine breite Treppe führt zum Langhaus der Abtei mit Chor, farbigen Fensterrosen und zwei bis fünf Seitenräumen. Die Lage der Reliquienkammer, Turmform und der Erhaltungszustand ändern sich mit dem Seed. Im Archiv und in der Reliquienkammer stehen befüllte Kisten. Grabschiefer, Bleichkies, Quarz und Leuchtkristalle liefern die Zutaten für das Kryptenmauerwerk, den Knochenfries, Irrlichtglas, Gratpfeiler, Runenpflaster und Kryptentreppen. Nebelbeeren wachsen im Moor. Für alle vier Fundorte wähle **Oval**, **512 × 512 Blöcke** und `nebelkrone:Glockenmoor 1~reich`. [Nebelkrone-Prüfszene](scenes/nebelkrone.ts)

**Grauweite** ist eine graue Kalksteppe mit rauer Muschelküste. An echten Süßwasserseen wechselt der Steppenstaub zu grünem Quellrasen mit Akazien und Dornbirnen. Im Quellgarten führen Terrassen zu zwei bis vier Pavillons. Öffnest du den Quellschieber, fließt das aufgestaute Wasser in ein tieferes Mosaikbecken. Im überdachten Samenlager stehen Dornbirnen, Quellboden und ein weiterer Schieber in einer Fundkiste. Weitere Fundorte sind die Rippenrast, die Kalkgratwarte, eine Salzhütte auf Pfählen und der versunkene Wellenhof. Aus den regionalen Materialien entstehen unter anderem Windkalkquader, Quellmosaik, Windtuch und Salzlaternen. Die Wetterautomatik mischt trockenen Dunst und Sandböen mit Küstenwind. Alle fünf Fundorte findest du mit **Oval**, **512 × 512 Blöcken** und `grauweite:Windbecken 0~reich`. [Grauweite-Prüfszene](scenes/grauweite.ts)

**Kronenfall** verbindet niedrige Ahornrücken, karge Brachen und nasse Senken mit den Ruinen eines alten Königreichs. In der Feste Dornkrone führen Treppen aus dem Hof auf beide Wehrgänge. Der Seed bestimmt Dach und Zustand des Thronsaals sowie drei bis sechs Hofräume. Im Vorratslager und hinter dem leuchtenden Siegel der Wappenkammer stehen Fundkisten. Daneben können die Kapelle der stillen Ernte, der Brachenhof mit erntbarer Graugerste, die Zisterne am alten Markt, das Uferzollhaus Grauwehr und ein verwilderter Wegschrein entstehen. Kronenquader, Hofpflaster, Dornwappen, Wachtlaternen, Pilgerfenster und Kronenstufen lassen sich an der Werkbank herstellen. Für alle sechs Fundorte wähle **Oval**, **768 × 768 Blöcke** und `kronenfall:Dornmark 0~reich`. [Kronenfall-Prüfszene](scenes/kronenfall.ts)

Auf großen Urban-Inseln wächst das Straßennetz des Hauptorts. Je nach Seed finden bis zu vier weitere Orte Platz. Wo das Gelände eine trockene Verbindung zulässt, führen asphaltierte Landstraßen von einem Ortsnetz ins nächste. Auf Gebirgsinseln kann der Steg an einer flachen Küste, sanften Hügeln, einer Talbucht oder einer Felsbucht liegen. Die F3-Anzeige nennt den Küstentyp beziehungsweise die Anzahl der Orte und Landstraßen.

Alle 56 Biome haben in Generator 30 je zwei zusätzliche regionale Fundorte und einen passenden Werkbankblock. In den Alpen stehen Schutzhütten und Gratwarten, im Mittelmeerraum Terrassen mit einem Presshaus, im Regenwald Kronenstege und in Urban ein Lagerhaus mit Ladebuchten. Im Mondsee liegen begehbare Uferbauten und betauchbare Ruinen mit Leuchtpflanzen. [Regionale Fundorte](src/world/prefabs/island/definitions/regional) · [Materialien](src/blocks/definitions/decoration/regional)

Die Wetterautomatik unterscheidet unter anderem Monsunwälder, salzige Dünen, alpine Grate und stürmische Küsten. [Biomklima](src/world/biome-atmosphere.ts)

Generator 31 gibt neuen Alpeninseln kantige Gipfel mit steilen Flanken und unterschiedlich ausgeprägten Graten. Die Gebirgszüge bleiben über Sättel verbunden. Die höhere Dauerschneegrenze lässt mehr von den gefalteten Lagen aus Granit, Kalkstein, Schiefer und Serpentin sichtbar. Auf den Flanken liegen Geröllfelder. Inseln aus Generator 30 behalten ihr Gelände, ihre Bauten und ihren Fortschritt. Eine Alpeninsel erhält das neue Relief beim Erstellen oder beim bestätigten Zurücksetzen im Adminmenü. Spielstände vor Generator 30 werden gemäß der Entwicklungsregel neu erzeugt.

Generator 32 wählt für neue Alpeninseln eine von acht Gebirgsformen. Für einen gezielten Start kannst du etwa `alpen:Säntis`, `alpen:Eiger`, `alpen:Mont Blanc`, `alpen:Matterhorn`, `alpen:Drei Zinnen`, `alpen:Seiser Alm`, `alpen:Jura` oder `alpen:Graubünden` als Seed verwenden. Ein Namenszusatz verändert die konkrete Insel, behält aber die gewählte Gebirgsform bei. Die F3-Anzeige nennt die Variante. Die dauerhafte Schneebedeckung reicht von grünen Hochalmen und Jurakämmen bis zu Hochlagen mit Gletscherzungen. Spielstände aus Generator 30 und 31 behalten ihr Relief.

Ab Generator 33 haben ausgewählte Berge einen gepflasterten Wanderweg mit Steinstufen. Ein Stichweg führt unterwegs zur Almhütte, der Hauptweg endet am Gipfelkreuz. Die Routen entstehen aus dem Seed und folgen trockenen Aufstiegsseiten. Zum Ausprobieren eignet sich der Seed `alpen:Graubünden-0~reich` auf einer ovalen Insel mit 768 × 768 Blöcken. Bestehende Inseln mit älterem Generator erhalten die Wege beim Neugenerieren.

Ab Generator 34 stehen an manchen Gipfeln umgekehrte Kreuze mit eigenen, seedbasierten Fundorten. Die Dekoration passt sich dem Hang an und hält den Aufstieg frei.

Ab Generator 35 sind neu erzeugte Aufstiegswege vier Blöcke breit. Die Steintreppen führen ohne Sprünge bis zum Gipfel und zur Almhütte. Einzelne Abschnitte sind mit Laternen am Wegrand beleuchtet. Ältere Inseln erhalten die breiten Wege beim Neugenerieren.

Ab Generator 36 folgen Gipfelwege zusätzlichen Hangkurven und sind je nach Abschnitt zwei bis vier Blöcke breit. Naturstein, Schiefer, Kalkstein und Lärchenholz wechseln sich ab. An ausgesetzten Stellen stehen Gratseilgeländer oder Berghandläufe. Der Seed `alpen:Graubünden-3~reich` zeigt die Varianten auf einer ovalen Insel mit 768 × 768 Blöcken. Stege auf Gebirgsinseln suchen eine flachere, landeinwärts offene Stelle an der Küste. Bei älteren Generatoren bleiben die gespeicherten Stegpositionen erhalten.

Ab Generator 37 beginnen die erschlossenen Wanderwege am landseitigen Ende des Bootsstegs. Mehrere Gipfel können sich den Zuweg teilen. Visiere einen Wegweiser an, um Richtung und Entfernung zum nächsten Gipfel oder zur Almhütte zu lesen. Der Seed `alpen:Graubünden-3~reich` bietet zwei erschlossene Gipfel auf einer ovalen Insel mit 768 × 768 Blöcken.

Auf der Inselkarte (F6) sind Wanderwege als orange Linien und Wegweiser als anklickbare Fahnen markiert. Die Fahnen zeigen Ziele, Himmelsrichtungen und Entfernungen. Ab Generator 38 sind Gipfelwege überwiegend fünf Blöcke breit und die Zuwege vom Steg meist drei. Laternen stehen entlang der Zuwege und Aufstiege und können auf Geländern sitzen.

Ab Generator 39 erhalten erschlossene Gipfel eigene Namen. Wo das Gelände es zulässt, verbinden Gratwege mehrere Gipfel. Auch in anderen Biomen führen Abzweige vom Steg zu Gebäudeeingängen. Wegbreite und Belag passen sich dem Gelände an. Kurze Lücken lassen sich mit abgestützten Bohlenwegen überbrücken, und durch Fels führen bei Bedarf beleuchtete Tunnel mit regionalem Mauerwerk oder Holzbalken. Die Fundortdichte und die erreichbaren Eingänge bestimmen, welche Wege entstehen.

Zum Ausprobieren eignen sich `alpen:Graubünden-3~reich` für eine Gratverbindung und `grauweite:Landweg 6~reich` für Tunnel und Bohlenweg. Wähle jeweils **Oval** und **768 × 768 Blöcke**. [Prüfszene für Tunnel und Bohlenweg](scenes/wanderpass.ts)

Generator 40 plant Wege in allen Biomen. Er bevorzugt wichtige erreichbare Fundorte und erkennt neben Türen auch offene Höfe und andere begehbare Zugänge. Wenn der Steg von den Fundorten getrennt liegt, führt ein ausgeschilderter Weg zu einem Aussichtspunkt. Die Beläge passen zum Ziel und zum Biom. Im Frostfjord führen Schieferpfade durch die Landschaft, in Feuchtgebieten wechseln Bohlen und feste Trittflächen, und an Ruinen überwachsen Moos und Erde das alte Pflaster. Probiere `frostfjord:Weitblick~reich` auf einer ovalen Insel mit **768 × 768 Blöcken** für Wege zur Fjordküche und zum Hangkloster.

Ab Generator 41 gehört jeder platzierte Fundort zum Wegenetz. Die Planung verbindet vorhandene Wege und Brücken, erschließt Pfahlbauten und markiert Tauchplätze bei Wracks und Riffen. Kurze, flache Querungen können einfache Steinbrücken mit niedriger Brüstung erhalten. Über längere Wasserlücken und tiefe Schluchten führen Hängebrücken mit Hanf-, Eisen- oder Kupfertragseilen, schlanken Abhängungen und beleuchteten Türmen. Welche Bauweise zum Einsatz kommt, hängt vom Gelände, Biom und Seed ab. Ein Fundort kann auf einen nahen Bauplatz ausweichen, wenn der erste Standort keinen sicheren Zugang zulässt. Für ein Beispiel wähle `suedsee:Inselsprung~reich`, **Archipel** und **768 × 768 Blöcke**. [Prüfszene für die Hängebrücke](scenes/haengebruecke.ts)

Generator 42 nutzt bestehende Wege als gemeinsame Hauptstrecken. Neue Fundorte bekommen möglichst kurze Zubringer. Wegweiser an Gabelungen zeigen die Ziele und den Rückweg zum Bootssteg. Auf der Inselkarte erscheint jeder gemeinsam genutzte Abschnitt einmal. In Treppentunneln sitzen die Lampen bündig in der Decke und an flachen Portalen in der Seitenwand. Die neue Planung greift beim Anlegen und Zurücksetzen von Inseln.

Hängebrücken verankern ihre Tragseile in Türmen auf beiden Deckkanten. An Kurven und verengten Decks enden die Seile am letzten tragfähigen Turmpaar. Die Korrektur der Brückenteile greift auch auf Inseln mit Generator 41.

Generator 43 plant Übergänge über Wasser und Schluchten mit vorhandenen Brücken-Prefabs. Die Querungen haben eigene, aus dem Seed erzeugte Namen auf den Wegweisern und der Inselkarte (**F6**). Zugänge zu Naturpfaden sind ausgeschildert. Schiefer und Sandstein passen die Wegmarken an kalte und trockene Regionen an. In den Alpen markieren Kreuze, Obelisken und Statuen ausgewählte Gipfel. Je nach Gelände führen Naturpfade, Leitern, kurze Felstunnel oder Gratwege hinauf. An Gabelungen stehen die Ziele auf einem gemeinsamen Schild. Oben am Gipfel weist eine granitene Wegmarke auf einen weiterführenden Gratpfad hin, wenn einer vorhanden ist. Zum Ausprobieren wähle `a57381c1da8d8fc5~reich`, **Alpen**, **Archipel** und **1024 × 1024 Blöcke**. [Prüfszene für die Nordwand-Querung](scenes/bruecken.ts) · [Prüfszene für Hochalmen](scenes/gipfelfund.ts)

Generator 44 fügt geschwungene Schluchten, Grotten und verzweigte Tunnel hinzu. Wo sich ein trockener Zugang anbinden lässt, führt ein ausgeschilderter Weg vom Steg zum Höhleneingang. F6 zeigt diese Zugänge. Die tieferen Kammern entdeckt man unter Tage, teils nur durch Graben. Je nach Biom liegen dort Quellseen mit leuchtenden Pflanzen, Frostgrotten, Kristallkammern, alte Schienenstollen, Krypten oder Lavabecken. Alle Hohlräume bestehen aus veränderbaren Weltblöcken. Für einen ausgeschilderten Eingang wähle `temperate:Schacht~reich`, **Oval** und **512 × 512 Blöcke**. [Prüfszene für Klamm und Stollen](scenes/hoehlen.ts)

Das **Erfolgsjournal** öffnet sich mit **F7**, über die Pause oder über die Startansicht. Es zeigt erreichte und offene Erfolge mit Fortschritt und Datum. Ziele zählen unter anderem Fußwege, Kletter- und Schwimmstrecken, Überfahrten, Fundorte, Höhlen und Handwerk. Fundorte müssen aus höchstens zehn Metern sichtbar sein. Weltweit zählt jeder Bauwerkstyp pro Biom einmal, auf der Insel jeder einzelne Fundort. Weltweite Erfolge sind dem jeweiligen Servercharakter zugeordnet. Ein Insel-Reset löscht deren Inselerfolge und ihren Fortschritt. Weltweite Erfolge bleiben erhalten.

Höhenziele erscheinen, sobald die Geländeprüfung oder ein Besuch einen ausreichend hohen natürlichen Gipfel bestätigt. Für **Über den Wolken** musst du auf mindestens **650 m** stehen. Flug und selbst gebaute Türme zählen dafür nicht. Neue Erfolge erscheinen nacheinander mit ihrem Pixelabzeichen und einer kurzen Fanfare.

Schritte und Landungen richten sich nach dem Block unter dem Fuß. Trockenes und nasses Gras, Erde, Kies, Sand und Fels haben unterschiedliche Geräusche. Nasse Dielen und Metall behalten ihren eigenen Klang. Überdachte Stellen verwenden keinen Wetterschnee, am Wasserrand kann Sand auch ohne Regen feucht sein. Dünner Schnee lässt den Untergrund noch hörbar, eine dicke Schicht dämpft ihn. Eis, Schneematsch und tatsächlich flaches Wasser haben eigene Aufnahmen. Regen und Wind werden unter einem Dach oder unter Wasser gedämpft. An Küsten und auf Überfahrten ist Brandung hörbar. In tiefen Höhlen und an brennenden Lagerfeuern wechseln die Umgebungsgeräusche. Lautstärke und Stummschaltung findest du im Pausenmenü. [Audioquellen](public/licenses/AUDIO-CREDITS.txt)

Würfelwild lädt Sounds in Leerlaufphasen vor und decodiert sie nach der ersten Spielinteraktion einzeln. Der Produktionsbuild legt die komprimierten Dateien nach Asset-Version im Browsercache ab. Falls der Browser diesen Speicher sperrt, greift der normale HTTP-Cache. Bei Stummschaltung oder in einem verborgenen Tab pausiert das Vorladen.

**F3** zeigt neben den FPS die längste Framezeit und die Anzahl langsamer Frames. Das **Diagnoseprotokoll** im Pausen- und Fehlerbildschirm lässt sich kopieren. Es erfasst Pausen zwischen Bildern, verspätete Timer, langsame Chunk-Antworten und die CPU-Zeit für Fernansicht, Licht, Effekte, Spiegelung und den WebGL-Aufruf. Die Zeit des WebGL-Aufrufs misst, wie lange der Aufruf den Hauptthread beschäftigt.

Der Name eines größeren Fundorts erscheint beim Betreten im HUD. Mit **F3** siehst du zusätzlich die Fundortdichte, die Anzahl der Orte und die Konfiguration des aktuellen Bauwerks. Seed und Bauplatz beeinflussen Fassaden, Dachformen, Baustoffe, Innenräume und einzelne Bauteile. [Stadtviertel](scenes/stadtviertel.ts) · [Ländliche Fundorte](scenes/laendliche-fundorte.ts)

In der **Stadtbibliothek** führen Treppen zu Galerien über dem offenen Lesesaal. Breite, Holz, Fensterfarben und Pflegezustand ändern sich mit dem Seed. Ein Regal lässt sich drehen. Dahinter liegen bis zu drei Archivkammern und eine gefüllte Kiste. Das Beispiel nutzt **Quadrat**, **512 × 512 Blöcke** und `urban:Quartier 0~normal`. [Stadtbibliothek-Prüfszene](scenes/stadtbibliothek.ts)

Die **Karawanserei am Handelsweg** kann als ländlicher Fundort in mehreren Biomen entstehen. Hinter dem Tor liegt ein Brunnen-, Waren- oder Feuerhof mit zwei Raumflügeln. Der Seed wählt vier bis acht Kammern und verlegt Gaststube und Vorratslager. Reisende finden Gebrauchsgüter in der Gaststube und Handelsware hinter dem Lagertor.

Die **Versunkene Arkadengalerie** lässt sich durchtauchen. Der Seed wählt einen Prozessionsgang, eine Kreuzgalerie oder einen Säulenhof mit ein bis drei Seitenkammern. In der Bergungskammer liegt eine Perlenkiste. Mit dem Gezeitenprisma schaltest du türkisfarbenes Licht und aufsteigende Lichtpunkte ein oder aus.

Im **Nordwerk-Speicher** führt eine Treppe zu Maschinenraum und Vorratskammer. Je nach Seed kommen eine Werkstatt, eine tiefere Treppe oder mehr Wasser im Becken hinzu. Löse den Druckschieber, um das Wasser in den eingefassten Ablauf fließen zu lassen.

Die **Wurzelsteigen** verbinden zwei bis vier Kronenplattformen. Eine Treppe beginnt am Waldboden. Je nach Seed geht es geradeaus oder über versetzte Wurzelbrücken bis zum überdachten Sammlerlager mit Vorratskiste.

Im Kreativkatalog findest du unter **Massivblöcke**, **Treppen** und **Halbblöcke** sechs aufeinander abgestimmte Materialserien aus Klinker, Ziegel und Quaderstein. Zwei Halbblöcke desselben Materials lassen sich zu einer vollen Zelle verbinden. Stuckgesims, Rosette, Schlussstein und Bronzemedaillon stehen unter **Ornamente & Stuck**. Unter **Hof & Zeltlager** findest du Heuballen und Zelttuch. Zwei passende schräge Zeltplanen findest du unter **Dachblöcke**. Die Werkbank bietet Rezepte für die Materialien, Bauformen und Ornamente. Bücherregale und Frachtverschläge lassen sich an Fundorten bergen oder im Kreativkatalog auswählen.

Korallen, Perlmuscheln, Waldporlinge, Vermessungssteine und versteinerte Muschelreliefs findest du im Sammelmodus an Fundorten. Taurollen, Bakenfeuer, Schnitzpfähle, salzgebleichte Planken und Windrosenmosaike kannst du auch an der Werkbank fertigen. Alle elf Blöcke stehen im Kreativkatalog.

In den **Mondseen**, im **Leuchtmoor** und in ausgewählten bestehenden Biomen findest du leuchtende Flora. Sternquell und Laternentang beleuchten Wasser und Untergrund in Türkis, Mondkelche und Schleierleuchtlinge leuchten violett. Die **Tangwälder** bilden mehrstöckige Tangbestände, die **Perlenlagune** sandige Buchten mit Seegras und Korallen. Im Wasser verbergen sich auch versunkene Stege, Rifftore und Quellheiligtümer. Die acht neuen Pflanzen lassen sich von Hand sammeln und wieder setzen.

Der Survival-Rucksack reist mit dem Charakter. Er bietet 192 Plätze hinter den acht Plätzen der Werkzeugleiste, neue Funde füllen zuerst die Werkzeugleiste. **Sortieren** fasst gleiche Stapel zusammen und ordnet den Rucksack nach Werkzeugen, Blöcken und übrigen Gegenständen, die Werkzeugleiste bleibt dabei unverändert. Auf Kreativinseln nutzt du den Materialkatalog. Dein Rucksack steht auf der nächsten Survival-Insel wieder zur Verfügung. Bauten und Kisten bleiben auf der jeweiligen Insel.


Im Mehrspieler wird beim Besuch einer früheren Survival-Insel ein alter Inselbestand einmalig in den Rucksack übernommen. Reicht der Platz nicht, bleibt der Altbestand dort gespeichert, bis du mit genügend freien Plätzen erneut beitrittst.

### Inselverwaltung

Öffne **Pause → Adminmenü**, um Tageszeit, Wetter, Himmel und Umgebungseffekte einzustellen. Neue Inseln starten bei Wetter, Himmel und Effekten jeweils auf **Automatisch**. Jede der drei Auswahlen lässt sich separat ändern. Bei einem gewählten Himmelsereignis springt die Uhr bei Bedarf in die passende Tageszeit. Im Mehrspieler übernehmen alle auf der Insel dieselben Einstellungen. Sie bleiben beim Speichern und Laden erhalten.

Auf einer Survival-Insel schaltet **Temporäres Creative** nur deinen Charakter auf freies Bauen um. Du kannst fliegen, sofort abbauen und unbegrenzt Materialien aus dem Katalog verwenden. Beim Ausschalten kehrst du zu deinem Survival-Inventar zurück. Bauten bleiben gespeichert. Inselwechsel, Zurücksetzen, Neuladen und eine neue Mehrspieler-Verbindung beenden den Modus.

Wähle Seed, Biom, Größe und Form der Insel. **Zufällig** füllt das Seed-Feld mit einem Vorschlag. Erst **Insel zurücksetzen** erzeugt die Insel mit den gewählten Einstellungen neu. Bauten, Geländeänderungen, platzierte Kisten samt Inhalt und Feuer gehen dabei verloren. Inselname, Routen und getragene Inventare bleiben erhalten. Alle verbundenen Spieler landen am neuen Bootssteg. Gespeicherte Positionen dieser Insel beginnen dort ebenfalls neu.

**Zufällige Insel** würfelt Seed, Biom, Größe, Form und Tageszeit aus. Die Vorschläge starten mit automatischem Wetter, Himmel und Effekten für das neue Biom. Prüfe oder ändere den Vorschlag und bestätige dann **Insel zurücksetzen**, um alle Werte gemeinsam zu übernehmen.

Wer eine Insel angelegt oder entdeckt hat, verwaltet sie. Für bestehende Inseln ohne gespeicherten Besitzer kann der Server über `WUERFELWILD_ADMIN_DISCORD_IDS` eine kommagetrennte Liste von Discord-Benutzer-IDs mit inselübergreifenden Adminrechten hinterlegen. Die Rechte werden mit dem bestätigten WatchYT-Konto abgeglichen. Bei einer lokalen Installation macht `WUERFELWILD_EVERYONE_ADMIN=1` jeden Spieler auf jeder Insel zum Admin. Im WatchYT-only-Betrieb verweigert der Server diese Einstellung.

Unter **Spieler online** können Inseladmins anderen verbundenen Spielern Adminrechte erteilen oder entziehen. Erteilte Rechte bleiben für das jeweilige Konto auf dieser Insel gespeichert. Inselbesitzer und serverseitig eingetragene Admins behalten ihre fest zugewiesenen Rechte. Mit **Zum Spieler teleportieren** und **Spieler zu mir holen** lässt sich ein Spieler an einen freien, begehbaren Platz in der Nähe des anderen versetzen.

### Inselbiome

Jede neue Insel hat genau ein Biom. Der Seed bestimmt das Biom, die Küstenform und die Details. Bei einer Entdeckung bleibt es dauerhaft derselben Insel zugeordnet. Das aktuelle Biom steht im HUD und am Anleger. Die Routenliste zeigt auch die Biome der Zielinseln.

Wenn du ein bestimmtes Biom ausprobieren möchtest, beginne den Seed mit dem Kürzel und einem Doppelpunkt, etwa `vulkan:Morgenbucht`. Den Seed änderst du in der Inselverwaltung. Unkartierte Inseln erhalten beim Entdecken automatisch ein Biom.

| Biom | Seed-Kürzel | Landschaft und Materialien | Sammelbares Lebensmittel |
| --- | --- | --- | --- |
| Mediterran | `mediterran` | Hügelland mit Kalkstein, Terrakotta und Olivenlaub | Oliven |
| Sumpf | `sumpf` | Flache Wasserarme, Torf, Schilf und Weidenlaub | Moosbeeren |
| Wüste | `wueste` | Dünen, Sandstein, Kakteen und Bäume an einer kleinen Oase | Kaktusfrucht |
| Steppe | `steppe` | Offene Grasflächen mit trockenem Steppengras und rotem Lehm | Wildhirse |
| Vulkan | `vulkan` | Krater mit Basalt, Vulkanasche und leuchtendem Glutgestein | Feigen |
| Urban | `urban` | Straßennetz, Ziegelruinen und Beton | Äpfel |
| Regenwald | `regenwald` | Hohe tropische Bäume, Dschungelboden und Bambus | Kakaofrucht |
| Nadelwald | `nadelwald` | Fichtenhänge, Nadelwaldboden und Nadelzweige | Steinpilz |
| Schlamm | `schlamm` | Schlickbänke, flache Rinnen und schlammige Ufer | Wasserkastanien |
| Winterlande | `winterlande` | Schnee, vereiste Teiche und verschneite Fichten | Winterbeeren |
| Alpen | `alpen` | Alpenrasen, Granithänge, Schneegranit und Schneegipfel | Preiselbeeren |
| Klippen | `klippen` | Steile Küsten aus Kreidefels und Schiefer | Sanddornbeeren |
| Südsee | `suedsee` | Helle Korallenstrände, Palmen und flache Riffe | Ananas |
| Birkenhain | `birkenhain` | Helle Birkenstämme, Moos und weiße Ufer | Birkenpilz |
| Herbstwald | `herbstwald` | Ahorn mit orangefarbenem Herbstlaub und Bernsteinlehm | Haselnüsse |
| Mammutwald | `mammutwald` | Hohe Mammutbäume über dunklem Waldboden | Himbeeren |
| Mangroven | `mangroven` | Flache Wasserläufe, Schlick und Mangrovenholz | Nipa-Frucht |
| Savanne | `savanne` | Roter Sand und vereinzelte Akazien | Tamarinde |
| Zedernhochland | `zedernhochland` | Blauschiefergrate mit Zedern | Zedernkerne |
| Nebelwald | `nebelwald` | Bewaldete Senken mit Moos und grünem Serpentin | Pfifferling |
| Ebenholzdschungel | `ebenholzdschungel` | Dichte, hohe Baumkronen und helle Ufer | Wilde Mango |
| Basaltwüste | `basaltwueste` | Lavabecken zwischen Basalt- und Obsidiankanten | Feigenkaktusfrucht |
| Aschelande | `aschelande` | Lavabecken zwischen Tuff, Asche und Bimsstein | Aschebeeren |
| Salzpfanne | `salzpfanne` | Flache Senken mit Salzkruste | Queller |
| Gipsdünen | `gipsduenen` | Helle Dünen über Gipsstein | Wüstendattel |
| Marmorkarst | `marmorkarst` | Marmorkuppen mit Travertinufern | Wilde Mispel |
| Kupfercanyon | `kupfercanyon` | Terrassen aus Eisenfels und Terrakotta | Pinienkerne |
| Smaragdtal | `smaragdtal` | Eingeschnittenes Tal mit Serpentin und Lärchen | Waldmeister |
| Frostfjord | `frostfjord` | Schneehänge und vereiste Rinnen aus Blauschiefer | Moltebeeren |
| Kristallhochland | `kristallhochland` | Blauschieferrücken mit Amethystaufschlüssen | Bergheidelbeeren |

Alle 30 Biome haben tiefe See und mehrere Reliefvarianten. Wüsten wechseln etwa zwischen Dünen, Tafelbergen und Schluchten. Sümpfe bilden verzweigte Wasserläufe, flache Lagunen oder trockene Hügel. In den Alpen skalieren Höhe und Ausdehnung der Gebirgszüge mit beiden Inselmaßen. Auf großen Inseln bilden Hauptkämme und Seitengrate mehrere Gipfel, Kare und Täler. Breitere Vorberge und Küstenhänge verbinden das Hochland mit den Stränden. Das natürliche Relief reicht maximal bis Y 960, die Baugrenze liegt bei Y 1023.

Der Seed wählt zusätzlich zwischen 15 Inselformen. Darunter sind T, L, O mit Lagune, I, U, Y, Rechteck, Quadrat, Kreuz, Sichel, Raute, Doppelinsel, Oval, Archipel und die organische Küste. Ausrichtung, Proportionen und Küstenverlauf variieren je nach Seed.

Ein gemeinsamer Meeresboden verbindet die Teilinseln eines Archipels. Auch Lagunen und die Gewässer zwischen Doppelinseln haben eine flachere Bank. Zur offenen See hin sinkt der Boden bis zum Grundgestein ab.

Im Sammelmodus hältst du beim Anvisieren einer Nahrungspflanze kurz die linke Maustaste gedrückt. Im Ziehmodus verwendest du dazu **J**. Die Ernte landet direkt im Rucksack und reist mit der Figur. Bei vollem Rucksack bleibt die Pflanze stehen. Auf älteren gemäßigten Inseln wachsen Brombeeren.

### Bergbau, Holz und Lava

Alle 30 Biome enthalten dieselben 17 mineralischen Rohstoffe. Die Adern liegen in unterschiedlichen Tiefen. Eisen, Kupfer, Zinn und Kohle findest du vergleichsweise nah an der Oberfläche. Diamant, Titan und Saphir liegen in der Tiefe unter Y = −118. Einzelne Biome haben reichere Vorkommen bestimmter Rohstoffe. Mit der Holzspitzhacke kannst du mit Eisen und Kupfer beginnen. Titan, Gold und Edelsteine erfordern eine Steinspitzhacke. Diamant-, Rubin-, Saphir-, Smaragd-, Opal- und Granatadern geben einzelne Edelsteine fürs Inventar.

Aus jedem Stamm entstehen drei Bretter seiner Holzart. Eiche, Birke, Lärche, Mammutbaum, Mangrove, Akazie, Zeder, Ahorn und Ebenholz haben eigene Farben und Maserungen. Die Holzart geht beim Herstellen auf Stäbe, Werkzeuggriffe, Werkbänke, Kisten, Bauteile und passende Dekorationen über. Verlangt ein Holzrezept Bretter und Stäbe, müssen beide aus derselben Holzart stammen. Die Varianten und Lava sind im Kreativkatalog verfügbar.

Vulkan, Basaltwüste und Aschelande erzeugen Lavabecken mit animierter Glut. Lava fließt langsam bergab und verteilt sich in freien Zellen. Beim Kontakt mit Wasser wird aus stehender Lava Obsidian. Fließende Lava erstarrt an tiefem Wasser zu Basalt und an flachem Wasser zu Naturstein. Im freien Bauen kannst du Wasser direkt auf eine anvisierte Lavazelle setzen. Im Sammelmodus verursacht Berührung Schaden. Erreicht die Gesundheit null, kehrst du mit deinem Rucksack zum Startpunkt zurück. [Prüfszene](scenes/lavakanal.ts)

### Schmelzofen und Metallwerkzeuge

Baue den Schmelzofen aus acht Natursteinen an der Werkbank und platziere ihn. Rechtsklick oder **K** im Ziehmodus öffnet die Schmelzansicht. Kupfer, Eisen, Zinn, Silber, Gold und Titan ergeben je einen Barren pro Erz. Pro Barren verbrauchst du eine Kohle, für Titan zwei. Braunkohleflöze liegen dicht unter der Oberfläche und liefern denselben Brennstoff. Aus Feuerstein und einem Holzstab kannst du an der Werkbank einen Feuerstarter herstellen. Die Barren landen im Rucksack.

Schmiede an der Werkbank aus Kupfer-, Eisen- oder Titanbarren und zwei Holzstäben eine Spitzhacke, Axt oder Schaufel. Spitzhacke und Axt brauchen drei Barren, die Schaufel einen. Metallwerkzeuge bauen schneller ab als Steinwerkzeuge. Titan ist die schnellste Stufe.

### Wetter, Himmel und Umgebungseffekte

Das Wetter wechselt automatisch. Das HUD zeigt die aktuelle Lage. Möglich sind unter anderem klarer Himmel, leichte oder dichte Bewölkung, Nebel, leichter und starker Regen, Monsun, Gewitter und Schnee. Die Muster mischen Nebelregen, Schneeregen, Schneestürme und Monsungewitter. 21 Klimaprofile stimmen Wetter, Himmel und Effekte auf die Biome ab. Die Farben für Horizont, Tageslicht und flaches Wasser richten sich ebenfalls nach dem Biom. Küsten bekommen häufiger Gischt und Sturm, Tropen bringen Perlmuttwolken und Monsun, kalte Inseln Schnee, Eiskristalle und Nebensonnen. Auf trockenen Inseln kommen Hitzedunst und Sandstürme vor.

Schneefall überzieht freie Böden, Felsflächen und Dächer mit einer sichtbaren Schneedecke. Im natürlichen Wetterverlauf wächst sie über mehrere Sekunden und taut nach dem Schneefall langsam ab. Überdachte Böden bleiben frei. Die Schneedecke ist ein Grafikeffekt.

Dichte, Farbe und Ausdehnung des Nebels folgen Klima, Wetterlage und Höhe des Betrachters. Detailblöcke, Fernlandschaft, Wasser und Himmel gehen am Horizont ineinander über. Ferne Lichtpunkte verblassen stärker als große Silhouetten. Wind bewegt den Bodennebel über natürlichem Gelände und Wasser, auch in entfernten Tälern und Buchten. [Nebel-Prüfszene](scenes/biom-nebel.ts)

Der Wind bewegt Gras und Wolken und beeinflusst die Niederschlagsrichtung. Regen erzeugt Ringe auf Wasser und dunkelt Boden im Freien ab. Auf flachen Stellen glänzt die Nässe, und auftreffende Tropfen erzeugen kurze Ringe. Nach dem Regen trocknet die Oberfläche allmählich. Dächer und Gelände fangen sichtbaren Niederschlag ab und dämpfen die Wettergeräusche. Die Wassermenge ergibt sich aus den Wasserzellen. Donner folgt dem Blitz mit kurzer Verzögerung. Wettergeräusche verwenden die allgemeine Lautstärkeregelung und Stummschaltung.

Bei klarem Himmel sind nachts mehr Sterne sichtbar. In manchen Nächten leuchten die Milchstraße, Sternschnuppen, silberblaue Nachtwolken, ein Mondhalo oder ein Kupfermond. Grüne und violette Polarlichter erscheinen häufiger über kalten Biomen. Einige Sonnenuntergänge färben den Himmel violett-orange oder goldfarben. Alle Spieler derselben Mehrspielerinsel sehen dieselben Himmelsereignisse. Beim erneuten Beitritt übernimmt der Browser den aktuellen Inselstand.

Umgebungseffekte wie Bodennebel, Glühwürmchen oder Leuchtsporen wechseln in eigenen Phasen. Mit **Keine Umgebungseffekte** bleiben Niederschlag und andere Wettereffekte aktiv. [Atmosphären-Prüfszene](scenes/insel-atmosphaere.ts)

Über Rotbruch können tagsüber dunkle Wolken im **Schwefelhimmel** und nachts kupferrote **Glutnächte** aufziehen. **Ascheregen**, **Rotstaubsturm** und **Glutgewitter** treiben Asche mit dem Wind. Das Glutgewitter bringt außerdem Blitze und glimmende Funken ohne Regen. Wenn Funkenflug aktiv ist, steigen über offener Lava in der Umgebung zusätzliche Funken auf. Dächer schützen vor Asche. Die Effekte sind auch im Adminmenü auswählbar.

In Nebelkrone ziehen **Grabdunst** und **Moorböen** auf. **Irrlichter** schweben bodennah, vor allem in der Dunkelheit. Der **Grablichthimmel** zieht grünviolette Wolkenbänder über die Insel. Bei einer **Sonnenfinsternis** dimmen Gelände und Wasser zusammen mit dem Himmel ab. Wetter, Himmel und Effekte kannst du einzeln im Adminmenü wählen.

### Updates während des Spielens

```sh
npm run update:client
```

Der Befehl baut und veröffentlicht den Browser-Client bei laufendem Server. Offene Tabs laden die neue Version im Hintergrund und übernehmen sie automatisch, sobald der aktuelle Stand sicher gespeichert und der Mehrspieler-Server kompatibel ist. Laufende Überfahrten und das Bearbeiten von Textfeldern verzögern den Wechsel. Danach öffnet sich dieselbe Welt oder Insel. Die Maussteuerung wird über **Fortsetzen** wieder aktiviert.

Für Änderungen am Spielserver baust du zuerst mit `npm run build:server` und startest den Prozess kontrolliert neu. Der Server speichert vor dem Beenden die Inseln. Verbundene Browser bleiben in der Welt und verbinden sich automatisch erneut. Bei unterbrochener Verbindung pausiert das Spiel, bis der Browser wieder mit der Insel verbunden ist.

### WatchYT und Deployment

Würfelwild kann direkt als eigenständige Anwendung oder in WatchYT gespielt werden. WatchYT stellt die eingebettete und die eigenständige Kontoansicht unter `/wuerfelwild/` bereit. Beide verwenden denselben Server, dieselbe Discord-ID aus der WatchYT-Anmeldung und damit denselben Survival-Rucksack. Die zuletzt benutzte Insel und Figur stehen nach der Anmeldung wieder zur Auswahl. Vorhandene Gastcharaktere behalten ihre eigene Identität.

Der Würfelwild-Dienst läuft standardmäßig auf Port 4180. Rust nimmt die Verbindungen an und startet den Node-Spielprozess. Für einen gemeinsamen lokalen Start gelten diese Einstellungen.

| Dienst | Einstellung |
| --- | --- |
| Würfelwild | `WATCHYT_URL=http://127.0.0.1:3000` |
| WatchYT | `WUERFELWILD_UPSTREAM=http://127.0.0.1:4180` |

Im Hosting verwendest du für beide Variablen die intern erreichbaren Origins. Der WatchYT-Proxy muss HTTP und WebSocket-Upgrades weiterleiten. Er entfernt `/wuerfelwild` aus dem Pfad und reicht die öffentliche Origin und die WatchYT-Sitzung an den Game-Dienst weiter. Das Frontend des Spiels bleibt am WatchYT-Origin. Der Game-Dienst braucht keine Discord-Zugangsdaten und kein WatchYT-Sitzungsgeheimnis.

Der WatchYT-iframe verwendet `/wuerfelwild/?embed=watchyt`. Seine Sandbox erlaubt Skripte, dieselbe Origin, Formulare, Pointer Lock und die durch einen Nutzerklick ausgelöste Navigation des Hauptfensters zum Login.

Im iframe verbindet Würfelwild ein bestätigtes WatchYT-Profil automatisch mit seiner zuletzt besuchten Insel. Der Server speichert die Position und Blickrichtung der Figur beim Autosave und beim Trennen der Verbindung. Nach dem Neuladen kehrt der Charakter dorthin zurück. Ohne freien gespeicherten Standort erscheint er am Startpunkt der Insel. Ist keine letzte Insel bekannt, führt ein Neuladen zur vorhandenen Startinsel am Kartenursprung. Beim ersten Besuch und nach einem fehlgeschlagenen Beitritt bleibt die Mehrspielerlobby verfügbar. Einladungen mit `?room=RAUMCODE` und die eigenständige Ansicht verwenden weiterhin den manuellen Beitritt.

```sh
docker build -t wuerfelwild .
docker run --rm -p 127.0.0.1:4180:4180 -v wuerfelwild-data:/data wuerfelwild
```

Für einen eingebetteten Container setze zusätzlich `WATCHYT_URL` auf die über das gemeinsame Netz erreichbare WatchYT-Origin. Binde `/data` dauerhaft ein und sichere es zusammen mit den Welten. Betreibe eine schreibende Würfelwild-Instanz pro Datenverzeichnis. Für den Healthcheck steht `GET /healthz` bereit.

### Privater Betrieb hinter WatchYT

Setze in Produktion `WUERFELWILD_WATCHYT_ONLY=1`. Der Dienst benötigt dann `WATCHYT_URL` und liefert Spielseite, Inhalte und WebSocket nur mit einer bestätigten Discord-Sitzung von WatchYT aus. Ein Browser ohne Sitzung wird beim Öffnen der Spielseite zur WatchYT-Anmeldung geführt. `/healthz` bleibt für den internen Healthcheck offen.

Laufen beide Dienste auf demselben Host, binde Würfelwild mit `HOST=127.0.0.1` und setze in WatchYT `WUERFELWILD_UPSTREAM=http://127.0.0.1:4180`. Bei getrennten Containern laufen beide im selben privaten Netzwerk. Verwende für `WUERFELWILD_UPSTREAM` den internen Game-Dienstnamen und veröffentliche keinen Game-Port. Die öffentliche URL ist ausschließlich `/wuerfelwild/` auf der vorhandenen WatchYT-Origin. Nutze für den finalen Funktionstest ein gültiges WatchYT-Konto und prüfe zusätzlich den Zugriff ohne Sitzung sowie die externe Unerreichbarkeit des Game-Ports.

### Biommusik

Die Inselmusik liegt im privaten S3-Speicher. Der Spielserver liest die Titelliste des aktuellen Bioms und reicht den ausgewählten MP3-Stream samt Byte-Ranges an den Browser weiter. Unter **Audio → Musik** lässt sich die Lautstärke separat einstellen. Im WatchYT-only-Modus gilt für Titellisten und Audiodateien dieselbe Anmeldung wie für das Spiel.

`python3 -B tools/soundtrack/generate.py --cutoff <ISO-Zeit-mit-UTC-Offset>` erzeugt und prüft mit dem lokalen Music Generator und YuE2 3B BF16 sechs Instrumentalstücke pro Biom. Dafür müssen der Music-Generator-MCP und FFmpeg verfügbar sein. Der Lauf lässt sich im selben Ausgabeordner fortsetzen. Exportiere fertige Songs aus der App als `source/<Song-ID>.mp3` im Ausgabeordner. Der Lauf prüft diese MP3s und trägt sie in den Katalog ein. Für Ersatzkandidaten wähle die Slots mit wiederholtem `--slot` (etwa `--slot vulkan-03`) und einen separaten Ausgabeordner unter `.soundtrack/`. Höre den Ausklang vor der Übernahme in den Spielkatalog ab. Jeder Auftrag und jede exportierte MP3 sind auf höchstens 360 Sekunden begrenzt. Starte für einen befristeten Lauf zuerst `tools/soundtrack/stop.py` mit derselben Frist als unabhängigen Dienst. Er beendet wartende und laufende Würfelwild-Aufträge über den MCP.

`.soundtrack/` ist der lokale Exportordner und bleibt außerhalb von Git und Container-Images. Setze lokal `WUERFELWILD_SOUNDTRACK_LOCAL_DIR=.soundtrack`, damit der Spielserver Kataloge und MP3s aus diesem Ordner streamt. Die sechs Slots gehören zur Morgendämmerung, Inselankunft, Rückkehr zum Startpunkt, zu Erfolgen, Wetterwechseln und zum Einbruch der Nacht. `npm run soundtrack:upload` veröffentlicht die Playlists in S3. Mit `npm run soundtrack:upload -- --biome alpen` lässt sich ein einzelnes Biom mit sechs fertigen Stücken übertragen. Das Kommando schreibt die Titelliste erst nach den sechs MP3s.

Der Spielserver und der Upload nutzen `WUERFELWILD_SOUNDTRACK_S3_BUCKET`, standardmäßig `WUERFELWILD_S3_BUCKET`. `WUERFELWILD_SOUNDTRACK_S3_PREFIX` hat den Standardwert `wuerfelwild/soundtrack/v1`. Optional setzt `WUERFELWILD_SOUNDTRACK_S3_ENDPOINT` einen eigenen Endpoint. Ansonsten gelten Endpoint und Region der S3-Konfiguration für Spielstände. Der Spielserver braucht Lesezugriff auf das Musikpräfix, das Upload-Kommando zusätzlich Schreibzugriff. Vite reicht Musik-Anfragen an den Spielserver weiter. Ohne Bucket liefert der Spielserver leere Titellisten.

## Spielmodi

- Auf bestehenden Kreativinseln gilt **Freies Bauen**. Die Werkzeugleiste enthält acht Plätze mit unbegrenztem Material. Im Katalog kannst du die Plätze neu belegen. Mit zweimal kurzem Tippen auf die **Leertaste** schaltest du den freien Flug um.
- **Erkunden und Sammeln** beginnt für neue Charaktere mit leeren Taschen. Holz und Wiesenboden kannst du mit der Hand abbauen. Verarbeite Holz zu Brettern und Stäben, platziere eine Werkbank und benutze sie. Die Holzspitzhacke erschließt Naturstein, mit der Steinspitzhacke gewinnst du Leuchtkristalle aus Leuchterz. Ein Leuchtblock entsteht an der Werkbank aus einem Kristall und zwei Brettern.

Modus und Seed gehören zur Welt. Ein leerer Seed erzeugt beim Anlegen einen Zufallsseed. **Morgenbucht** ist der Seed der Startvorschau. Die Einführung reagiert auf ausgeführte Aktionen und lässt sich in der Pause ausblenden.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| **W A S D**, Maus | Bewegen und umsehen |
| **Leertaste**, **Shift** | Eine Blockstufe springen, beim Anlaufen an einer Kante bis zu zwei Blöcke klettern oder schwimmen. Mit Shift schneller bewegen. |
| **F** | Gleitschirm in der Luft öffnen oder einklappen |
| **W**, **S**, **A/D** im Gleitflug | W beschleunigt den Sinkflug. S richtet den Schirm auf und bremst. A/D lenken links und rechts. |
| **2× Leertaste** | Flug im freien Bauen ein- oder ausschalten |
| **Leertaste**, **Q** im Flug oder Wasser | Steigen oder sinken |
| **Linksklick** | Abbauen. Im Sammelmodus gedrückt halten. |
| **Rechtsklick**, **Strg + Rechtsklick** | Platzieren oder Werkbank, Schmelzofen, Kiste und Tür benutzen. Mit Strg an der jeweiligen Oberfläche bauen. |
| **1–8**, **Mausrad** | Werkzeugleistenplatz auswählen |
| **V** | Zwischen Ego- und Drittpersonansicht wechseln |
| **G** | Fackel in die linke Hand nehmen oder wegstecken, im Sammelmodus aus dem Inventar |
| **T** | Am Bootssteg die Weltkarte öffnen |
| **R** | An der offenen U-Bahn-Tür einsteigen oder beim Halt aussteigen. Auf älteren Inseln bedient R auch den Aufzug. |
| **E**, **Esc** | Inventar oder Katalog öffnen. Mit Esc pausieren und fortsetzen. |
| **F3** | Leistungsdaten, Insel- und Prefab-Konfiguration ein- oder ausblenden |
| **F5** | Temporäres Creative mit Insel-Adminrechten umschalten |
| **F6** oder **M** | Draufsicht der aktuellen Insel öffnen und schließen. Auch im Pausenmenü verfügbar |

Die Inselkarte zeigt Gelände, Bergseen, sichtbare Bauten, Bootssteg und deinen Standort. Auf erschlossenen Inseln zeigt sie auch die U-Bahn-Linien und ihre Zugänge. Im Mehrspieler siehst du außerdem Namen und aktuelle Positionen der verbundenen Mitspieler auf der Insel. Mit Mausrad oder **+/−** zoomst du, mit Ziehen oder den Pfeiltasten verschiebst du die Karte. **Ganze Insel** stellt die Übersicht wieder her.

U-Bahn-Wagen halten selbstständig an jeder Station. Geh an die offene Tür und drücke **R**. Beim gewünschten Halt steigst du mit **R** wieder aus. Ab Generator 68 führt ein ausgeschilderter Zugang vom landseitigen Steg zur ersten Station, wenn das Gelände eine Verbindung zulässt. Beleuchtete Treppen führen zu Bahnsteigen mit einem Gleis pro Richtung. Große Inseln bekommen mehr Halte entlang von Nord-Süd-, Ost-West-, Ring- oder Archipelstrecken. An ausgeschilderten Umsteigestationen sind die Bahnsteige zu Fuß verbunden. Auf der **F6-Karte** bewegt sich deine Position auch während der Fahrt mit.

Ab Generator 69 liegen Halte bevorzugt an begehbaren Wegen und Ausflugszielen. Die größeren Bahnsteige haben mehr Platz am Treppenfuß. Treffen sich zwei Linien mit benachbarten Gleisen auf derselben Höhe, kann ein gemeinsamer Bahnsteig den Umstieg ermöglichen. Im Wagen zeigt die Fahrtanzeige den aktuellen Abschnitt und bis zu drei folgende Halte.

Generator 70 ergänzt Dreiwagenzüge mit Türen an jedem Wagen, durchgehende Schienenkurven und fest montierte Deckenleuchten. Tunnelschilder zeigen Linie, nächsten Halt und Entfernung. Unter hohen Bergen können Rampen die Bahnsteige näher an die Oberfläche bringen. Beim Umsehen bleibt der Blick am fahrenden Wagen ausgerichtet.

Wähle **Mit Ziehen spielen**, wenn der Browser die Mausfreigabe einschränkt oder du lieber mit gedrückter linker Maustaste schaust. **J** baut ab, **K** platziert oder benutzt den anvisierten Block, **Strg + K** baut an dessen Oberfläche.

In Browsern mit Keyboard Lock hält **Vollbild mit Mausfang** die Maus auch im Pausenmenü gefangen. Drücke kurz **Esc** zum Pausieren oder Fortsetzen. **Tab** und **Enter** bedienen das Menü, auch die Schaltfläche **Maus freigeben**. Gibt der Browser die Maus frei, versucht **Esc**, sie erneut zu fangen. Falls der Browser dazu eine neue Eingabe verlangt, fängt **Enter** oder ein Klick auf **Fortsetzen** die Maus wieder.

In der Drittpersonansicht siehst du deine Spielfigur über die Schulter. Im Einzel- und Mehrspieler erscheint deine gewählte Figur. Bei sehr engen Stellen wechselt die Kamera vorübergehend in die Ego-Ansicht. Die Kameraeinstellung findest du auch im Pausenmenü.

In der Ego-Ansicht siehst du beim Abbauen den Schlag deiner Hand oder deines Werkzeugs. Im Sammelmodus breiten sich Risse bis zum Bruch aus. Der Block zerfällt in animierte Splitter. Beim freien Bauen bricht er sofort.

Materialkatalog und Herstellung zeigen ihre Einträge als Symbole. Fahre mit der Maus über ein Symbol oder fokussiere es per Tab, um Name und beim Rezept die Zutatensymbole zu sehen. Die Zahlen an den Zutaten zeigen Vorrat und Bedarf. Über den Zutatensymbolen erscheinen deren Namen. Ein Klick auf ein herstellbares Rezept produziert einmal. **Alle** im Hinweis stellt die maximal mögliche Menge her.

## Werkzeuge

Drücke im **Freien Bauen** auf **E** und weise unter **Werkzeuge** ein Modell einem Leistenplatz zu. Im Sammelmodus stellst du Werkzeuge an der platzierten Werkbank her. Wähle den Leistenplatz mit **1–8**, um das Werkzeug in der Ich-Perspektive zu sehen.

| Werkzeug | Rezept und Einsatz |
| --- | --- |
| Holzspitzhacke | 2 Bretter und 2 Holzstäbe. Baut Naturstein ab. |
| Steinspitzhacke | 3 Natursteine und 2 Holzstäbe. Baut Naturstein schneller ab und erschließt Leuchterz. |
| Steinschaufel | 1 Naturstein und 2 Holzstäbe. Baut Wiesenboden, Erde und Sand im Sammelmodus schneller ab. |
| Gartenhacke | 2 Natursteine und 2 Holzstäbe. Rechtsklick oder **K** auf die freie Oberseite von Wiesenboden oder Erde erzeugt Ackerboden. |
| Holzfälleraxt | 3 Natursteine und 2 Holzstäbe. Baut Stämme, Bretter und Werkbänke im Sammelmodus schneller ab. |
| Feueranzünder | 1 Naturstein und 1 Holzstab. Entzündet Holz, Laub und Lagerfeuer per Rechtsklick oder **K**. |

## Kisten, Türen und Dekoblöcke

Eine **Kiste** entsteht aus sechs Brettern an der Werkbank. Öffne sie mit Rechtsklick oder **K**. Sie bietet 24 Plätze, dein Rucksack daneben 192 Plätze hinter der Werkzeugleiste. Klicke im Sammelmodus auf den gewünschten Stapel und dann auf seinen Zielplatz. Im freien Bauen kannst du einen Platz mit einem Stapel aus deiner Werkzeugleiste füllen, Stapel verschieben und Plätze leeren. Im Mehrspieler teilen sich alle dieselbe Kiste und öffnen sie nacheinander. Der Inhalt bleibt beim Speichern, auf der Insel und beim Herunterfallen erhalten. Leere eine Kiste vor dem Abbau oder Anzünden.

**Türen** gibt es aus Standardholz, Birke, Lärche, Mammutbaum, Mangrove, Akazie, Zeder, Ahorn und Ebenholz. Sie brauchen zwei freie, trockene Zellen übereinander. Rechtsklick oder **K** öffnet und schließt das Türblatt. Beim Abbau erhältst du eine Tür zurück.

Es gibt **108 Dekoblöcke** für Holz, Stein, Keramik, Metall, Innenräume und Gärten. Damit kannst du Parkett, Kassettentäfelung, Reliefs, Dachziegel, Gitter, Teppiche, Hocker, Pflanzkübel und Beeteinfassungen bauen. Dekorative Laternen beleuchten ihre Umgebung. Teppiche sind begehbar. Im freien Bauen findest du die Blöcke über **Kategorie → Alle Dekoblöcke** oder die Materialsuche. Im Sammelmodus stellst du sie an der Werkbank her und findest sie über die Rezeptsuche.

### Fenster, Treppen und Zäune

Fenster, Treppen und Zäune gibt es in allen neun Holzarten und in Varianten aus Stein oder Metall. Fenster und Treppen richten sich beim Platzieren nach dem Blick aus. Die Fenster lassen Licht und Sicht durch und halten die Spielfigur auf. Über die halben Stufen läufst du ohne Sprung. Zäune verbinden sich automatisch mit benachbarten Zäunen und massiven Wänden.

Im Sammelmodus schmilzt der Schmelzofen aus drei Sandblöcken und einer Kohle drei Glasscheiben. An der Werkbank entstehen daraus die Fenster. Treppen und Zäune haben eigene Werkbankrezepte.

**Leitern** aus Holz, Eisen oder Kupfer setzt du an feste Seitenwände. Mit **W** in Richtung der Leiter oder der **Leertaste** kletterst du hoch. Mit **S** oder **Q** steigst du hinunter. Halte am Ende **W**, um auf die obere Plattform zu treten.

**Zauntore** gibt es passend zu allen Zaunmaterialien. Sie passen ihre Ausrichtung an angrenzende Zäune an. Mit **Rechtsklick** oder **K** im Ziehmodus öffnest und schließt du sie am Torflügel. Leitern und Zauntore findest du im Materialkatalog oder in der Rezeptliste der Werkbank.

### Dachblöcke und Halbblöcke

**Dachblöcke** gibt es aus neun Holzarten, Tonziegeln, Schiefer, Basalt, Kupfer und Sandstein. Die Schräge steigt in Blickrichtung an. Setze für ein Satteldach zwei Reihen aus entgegengesetzten Richtungen. Die Spielfigur kann die Schräge hinauflaufen.

**Halbblöcke** gibt es aus neun Holzarten, Naturstein, Sandstein, Basalt, Ziegel, Marmor und Quarz. Ziele beim seitlichen Platzieren auf die gewünschte Hälfte. Auf einer Oberseite entsteht ein unterer Halbblock, an einer Unterseite ein oberer. Setze einen Halbblock gleichen Materials auf die freie Mittelfläche, um beide zu verbinden. Beim Abbau erhältst du beide zurück, wenn dein Inventar Platz dafür hat.

Im freien Bauen findest du beide unter ihrer eigenen Kategorie. Im Sammelmodus ergeben drei passende Materialblöcke an der Werkbank vier Dachblöcke oder sechs Halbblöcke.

## Feuer und Bäume

Stelle ein **Lagerfeuer** im Inventar aus 3 Stämmen und 4 Natursteinen her. Im freien Bauen findest du es unter **Baumaterial**. Platziere es und benutze den **Feueranzünder** darauf. Mit **Strg + Rechtsklick** oder **Strg + K** löschst du es mit dem Feueranzünder in der Hand. Im Sammelmodus geht das auch mit leerer Hand. Wasser an der Seite oder von oben löscht ebenfalls.

Aus einem Holzstab und einem Brett entstehen im Inventar zwei **Fackeln**. Im freien Bauen stehen sie im Materialkatalog. Platzierte Fackeln leuchten sofort und entzünden keine Nachbarblöcke. Fackeln beleuchten ihre Umgebung bis zu 18 Blöcke weit, Leuchtblöcke bis zu 20 und brennende Lagerfeuer bis zu 24. Bei freier Sicht erscheinen platzierte Lichtquellen und brennende Lagerfeuer auch jenseits geladener Chunks als Leuchtpunkte. Wetternebel begrenzt ihre Sichtbarkeit.

Holzstämme, Bretter, Werkbänke und Laub brennen ab. Offene Brände greifen auf benachbarte Holzblöcke über. Die Feuerstelle hält ein Lagerfeuer in seiner Steinrunde. Feuer pausiert in entladenen Bereichen und setzt sich nach der Rückkehr fort.

Je nach Biom und Seed wachsen Eichen, stufige Fichten, schmale Pappeln, breitkronige Weiden und weitere Baumarten.

## Grafik und Wasser

Im Pausenmenü unter **Grafikqualität** ist **Realistisch** vorausgewählt. Dieser Modus nutzt dynamische Sonnenschatten, Materialrelief und Landschaftsspiegelungen im Wasser. **Reduziert** senkt die Renderauflösung und verwendet einfachere Beleuchtung und Himmelsspiegelungen.

Die **Detail-Sichtweite** regelt den räumlichen Radius um die Kamera von 32 bis 256 Metern in Schritten von 16 Metern. Der Ausgangswert beträgt 64 Meter. Sobald die Fernansicht verfügbar ist, zeichnet das Spiel Detailblöcke nur in Chunkabschnitten, die diese Kugel berühren. Die natürliche Oberfläche und Bäume gehen in einem bis zu 64 Meter breiten Bereich in die Fernansicht über. Beim Blick aus großer Höhe übernimmt die Ferndarstellung auch direkt unter der Kamera. Die **LOD-Qualität** reicht von **Sparsam** bis **Panorama**. Ab **Hoch** zeigen entfernte Spielerbauten auch Blocktexturen. Das Geländeraster reicht auf klassischen Inseln bis zu einem Block in **Panorama**. Regionale Inseln verwenden abhängig von Qualität und Ausdehnung ein gröberes Raster und eine begrenzte Anzahl entfernter Baumkronen. Die Einstellung lässt sich während des Spiels ändern und wird im Browser gespeichert.

Ein Chunk breites Zwischenmesh verbindet das Voxelgelände mit dem Höhenprofil der Fernansicht. Kleine Nahtflächen schließen Lücken an natürlichen Geländekanten. Geländetexturen und Beleuchtung gehen schrittweise in die Fernansicht über. Entfernte Nadelbäume haben abgestufte Kronen.

Tiefes, freies Meer nutzt oberhalb der Wasserlinie eine gemeinsame Oberfläche über Detailgrenzen hinweg. Für kürzlich erkundete Chunks hält das Spiel bis zu 16 MiB unveränderte Generatordaten inklusive Meeresboden im Speicher. Änderungen werden nach dem Laden der Generatordaten angewendet.

Beim Öffnen einer Welt erscheint zuerst die Fernansicht hinter dem Ladepanel. Bei großen Inseln mit sehr hoher LOD-Qualität wird die Ferngeometrie danach verfeinert. Chunk-Worker zeichnen zuerst die Außenflächen und Abschnitte auf Spielerhöhe. Tiefere Abschnitte ergänzen die vorhandenen Meshes anschließend. Beim Blick von oben berücksichtigt die Sichtweite den Höhenunterschied zum Meer.

Die Alpen folgen einer zusammenhängenden Kette mit Pässen, schneebedeckten Gipfeln und Felsflanken. Königsgipfel bildet einen dominanten Einzelberg, Kreidebruch helle Küstenabbrüche und Tafelkrone gestufte Sandsteinplateaus mit Schluchten.

Die Fernansicht enthält Spielerbauten aus gespeicherten Blockänderungen sowie den generierten Bootssteg samt Verzierungen. Beim Näherkommen übernehmen die detaillierten Chunks mit Glas und Änderungen an der natürlichen Landschaft. Die Fernsicht berücksichtigt die Diagonale aus beiden Inselmaßen und der vertikalen Ausdehnung. Bei klarem Wetter reicht sie auch auf der größten Insel bis zur gegenüberliegenden Küste, sofern das Gelände den Blick freigibt. Nebel und Unterwassertrübung verkürzen die Sicht.

Auf freiem Wiesenboden wachsen dreidimensionale Grashalme, die sich in Böen biegen.

## Schwerkraft und Wasser

Holz, Stein, Erde und alle weiteren beweglichen Blöcke fallen, sobald ihnen die Abstützung fehlt. Eine Verbindung zu einer tragenden Wand, einem Pfeiler oder anderen abgestützten Blöcken hält auch einen Überhang. Grundgestein bleibt fest. Fallende Blöcke verdrängen Wasser.

Fallende Laubblöcke werden zu kleinen Blattsprites. Am Boden verteilen sie sich auf freie Nachbarfelder. Mehrere Blätter derselben Art können sich einen Sprite teilen. Im Sammelmodus sammelst du erreichbare Funde auf Fußhöhe automatisch im Umkreis von drei Blöcken ein. Goldbraune Samen im Laub bringen zusätzlich die Saat der Baumart. Wähle den Samen in der Werkzeugleiste und pflanze ihn mit **Rechtsklick** oder **K** auf geeigneten Boden wie Erde oder Sand. Bei freiem Platz wächst daraus in rund 36 Spielsekunden ein Baum. Laubdrops und abgeschlossene Wachstumsstufen bleiben im Spielstand erhalten.

Palmen haben je nach Standort schräg gestufte Stämme und unterschiedlich lange, nach unten gebogene Wedel. Stamm und Wedel greifen auch über Chunkgrenzen hinweg ineinander. Eine verwurzelte Palme steht stabil, nach einem Schnitt im Stamm kann sie absacken.

Wasser fließt nach unten und gleicht seine Höhe in verbundenen Becken aus, auch durch einen untergetauchten Durchlass. Die vorhandene Wassermenge bleibt beim Fließen und Verdrängen erhalten. Im **Freien Bauen** füllt **Wasser** aus dem Katalog eine Zielzelle einmalig. Mit dem ausgewählten Wasserwerkzeug kannst du eine anvisierte Zelle auch leeren. Der äußere Ozean liegt außerhalb der Flüssigkeitssimulation. Blockpositionen und Wasserstände werden gespeichert. Im Mehrspieler berechnet der Server dieselben Regeln für alle.

Jenseits der Baugrenze kannst du weiterschwimmen und im **Freien Bauen** weiterfliegen. Im Sammelmodus kostet das offene Meer nach vier Sekunden im Wasser langsam Leben. Innerhalb der Baufläche erholst du dich. Beim Ertrinken startest du mit deinem Inventar am Startpunkt.

Windrichtung und Windstärke bestimmen den Seegang. Starkregen verstärkt den Wellengang, bei rauer See bilden sich Schaumkronen und Brandung. Das Boot hebt und neigt sich mit den Wellen. Die Wellenform wird auf der GPU erzeugt. Die Flüssigkeitssimulation berechnet den Wasserstand und das Volumen in Blöcken.

## Speichern

Der Spielserver speichert Blockänderungen, Kisten, Survival-Inventar, Weltzeit und Feuer. Bei WatchYT speichert er auch die zuletzt besuchte Insel, Position und Blickrichtung des Charakters. Der Browser hält Einstellungen und die Gastidentität. Frühere Browserwelten werden von der Startseite nicht mehr geladen.

Der Spielserver stellt eindeutig zuordenbare beschädigte Inseln wieder her. Inselcode, Routen und gültige Charakterdaten bleiben erhalten. Die Inselrevision steigt und die Spieler starten am neu erzeugten Bootssteg. Bei konfiguriertem S3 wird die Wiederherstellung dort gespeichert.

Generator 21 sucht für hohe Gipfel und Klippen nach trockenen, zusammenhängenden Anstiegsseiten. Die Flanken passen sich dem Relief an und behalten auf den übrigen Seiten ihre Felsabbrüche. Auf Inseln mit wenig Platz fällt das Relief niedriger aus. Entlang der Anstiege reichen Springen und Klettern.

In feuchten Biomen können Flüsse aus dem Hochland bis zur Küste führen. Ihr Wasserstand gehört zum generierten Flussbett und bleibt ohne laufende Wasserphysik erhalten. Ein gesetzter Block belegt die Flusszelle. Sobald er entfernt wird, liegt dort wieder Flusswasser. Flussbrücken passen sich an die Ufer an. Auf manchen Alpen-Archipelen verbinden Hochbrücken zwei ähnlich hohe Felsflanken über dem Meer. Deck, Geländer und Beleuchtung variieren mit der Insel. Beide Brückentypen werden als normale Weltblöcke erzeugt.

Wer das Flussufer oder das Flussbett direkt aufgräbt, kann Wasser in einen tiefer liegenden Kanal oder ein Becken leiten. Die Öffnung speist den Abzweig, während der Pegel im Fluss erhalten bleibt. Ein Block in der Öffnung stoppt den Zufluss. Das bereits abgeflossene Wasser bleibt Teil der normalen Wassersimulation.

Generator 26 baut Spielstände aus Generatorversion 1 bis 25 einmalig neu auf. Der Spielserver führt die Migration beim Öffnen der Inselstände aus. Der Reset leert Inventare und Kisten, entfernt Blockänderungen und Feuer und setzt die Spielfiguren an die neuen Bootsstege. Namen, Seeds, Inselkonfiguration, Kartenpositionen, Routen und WatchYT-Profile bleiben erhalten.

Die Anleitung für neue Blöcke erklärt die Definitionsdateien, Materialfamilien und stabilen IDs. [Einen Block ergänzen](ARCHITECTURE.md#einen-block-ergänzen)

Weitere Projektdokumentation findest du unter [Architektur](ARCHITECTURE.md), [Abnahme](VERIFICATION.md), [Asset-Herkunft](CLEAN_ROOM.md) und [Lizenzhinweise](public/THIRD-PARTY-LICENSES.txt).

## Assets mit Blender erstellen

Mit `npm run blender -- tools/blender/smoke.py` erzeugst du eine editierbare Szene, ein GLB-Modell, eine Holztextur und ein Vorschaubild. Die [Blender-Anleitung](tools/blender/README.md) beschreibt den lokalen Workflow für weitere Assets.
