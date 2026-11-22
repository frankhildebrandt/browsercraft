# Abnahme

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

Die 86 automatisierten Tests decken unter anderem Koordinaten, Welterzeugung, Küste, Chunkflächen, Wasser, Blockschwerkraft, Gras, Worker-Revisionen, DDA, Spielerphysik, Kamerakollision, Abbau, Inventar, Werkzeuge, Feuer, Figuren, Mehrspieler und versionierte Speicherung ab.

## Figuren und Mehrspieler

Three.js lädt die drei ausgelieferten GLB-Modelle mit je sieben Clips. Der Test spielt den Laufclip pro Modell ab und prüft die Bewegung des betreffenden Beingelenks. Er prüft außerdem die eingebetteten Farben und kantigen Flächennormalen der Köpfe. Raumtests prüfen gemeinsame Edits, die Abweisung veralteter Ziele, das Freihalten eines mitspielenden Körpers, synchronisiertes Feuer und Edits in entladenen Chunks.

Zwei getrennte Headless-Profile von Edge 158.0.4370.33 auf demselben Mac haben einen Raum erstellt und per Code betreten. Beide geladenen Figuren waren im Raum verfügbar. Das zweite Profil erhielt die Laufbewegung sowie das Setzen, Abbauen und erneute Setzen desselben Blocks. Nach Beenden und Neustart des Node-Servers konnte eine neue Verbindung dem Raum mit demselben Code beitreten. Der letzte Block wurde aus dem gespeicherten Raum rekonstruiert. Es gab keinen Lasttest mit acht Spielern oder über das Internet.

Der Test wurde auch im Survival-Modus ausgeführt. Zwei Profile traten mit leeren Inventaren bei. In einer vorbereiteten Raumwelt baute ein Spieler einen Stamm ab, stellte drei Bretter her und setzte eines davon. Der andere Spieler erhielt die Blockänderungen und keine Beute. Nach einem Serverneustart stellte der Wiederbeitritt im ursprünglichen Browserprofil sowohl den gesetzten Block als auch die zwei übrigen Bretter wieder her. Die automatisierten Raumtests prüfen zusätzlich gleichzeitigen Abbau, Werkbankzugriff und den Erhalt von Gegenständen nach dem Ertrinken.

## Drittpersonkamera

Im Edge-Mehrspielertest wurde die eigene Figur über die Schulter sichtbar. Setzen und Abbauen funktionierten mit dem projizierten Fadenkreuz. Im Einzelspieler wurden die Kameraeinstellung im Pausenmenü und der Rückwechsel mit **V** geprüft. Automatisierte Tests decken den freien Kamerapfad, das Ausweichen bei Wänden und den Rückfall in die Ego-Ansicht bei zu engem Raum ab.

## Schwerkraft und Wasserausgleich

Zwei lokale Edge-Headless-Profile erhielten dieselbe Bewegung eines Brettblocks, als dessen Stütze abgebaut wurde. Ein in der Testwelt vier Zellen über dem Becken gesetzter voller Wasserblock fiel herunter und verteilte sich auf drei Zellen. Der nach dem Beenden des Servers gelesene Raumspielstand enthielt die gelandeten Bretter, die entleerte Ausgangszelle und genau 64 Volumeneinheiten im Becken. Automatisierte Tests prüfen den Erhalt des Volumens beim Fließen über Chunkgrenzen, beim Verdrängen durch fallende oder gesetzte Blöcke, beim Ausgleich über untergetauchte Durchlässe sowie beim erneuten Laden und späteren Beitritt. Sie prüfen auch das Ablaufen natürlich erzeugten Wassers und die Trennung vom äußeren Ozean.

## Grenzen der Abnahme

Chrome, Firefox und Safari sowie die Wiedergabe über physische Lautsprecher bleiben offen. Die ursprüngliche Browserabnahme wechselte nach zwei Zeitüberschreitungen des T3-Snapshots zu Edge. Vite meldet für das größte minifizierte JS-Bundle seine 500-kB-Größenwarnung. Das Bundle liegt bei rund 701 kB beziehungsweise rund 191 kB gzip-komprimiert.
