# Abnahme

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
