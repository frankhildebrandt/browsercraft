# Architektur

| Bereich | Verantwortung |
| --- | --- |
| [Spiel](src/game/app.ts) | Start, Laden, Spielen, Inventar, Pause und Fehler. Die Simulation läuft in 60 festen Schritten pro Sekunde und holt pro Frame höchstens fünf Schritte nach. |
| [Welt](src/world/world.ts) und [Generator](src/world/terrain.ts) | Maßgebliche Zellen, Weltrand, Ausgangslandschaft und Änderungen. Geladene Spalten halten sechs Abschnitte aus je 16³ Zellen in einem zusammenhängenden `Uint16Array`. |
| [Chunkverwaltung](src/world/chunk-manager.ts) und [Mesher](src/world/mesher.ts) | Zwei Worker priorisieren die Umgebung nach horizontaler Entfernung. Die Arbeitsmenge ist durch den Bereich um den Spieler und zwei gleichzeitig laufende Aufträge begrenzt. Geometrie entsteht abschnittsweise mit verdeckten Flächen ausgespart. |
| [Renderer](src/render/renderer.ts) | Kamera, Himmel, Licht, Nebel, Wasser und Partikel. Pro Grafikmodus verwenden alle Geländechunks ein gemeinsames Material. Three.js prüft die Abschnitte gegen den Kamerafrustum. |
| [Spieler](src/game/player.ts), [Eingaben](src/game/input.ts) und [Interaktion](src/game/interaction.ts) | Kollisionsabfrage aus der Welt, Maussteuerung und Blockaktionen. DDA liefert das Ziel, seine Eintrittsfläche und das Nachbarfeld für dieselben HUD- und Spielregeln. |
| [Inventar](src/game/inventory.ts) und [Rezepte](src/game/crafting.ts) | 24 Plätze mit acht Werkzeugleistenplätzen, Stapeln bis 50 und einzeln belegten Werkzeugen. Herstellung prüft den vollständigen Inventarentwurf nach Zutatenverbrauch. |
| [Speicherung](src/save/save-service.ts) und [Spielstand](src/save/save-record.ts) | Versionierte IndexedDB-Datensätze. Welt und Inventar bilden einen gemeinsamen Schnappschuss. Transaktionen prüfen die erwartete Revision und schützen vor Überschreibungen aus anderen Tabs. |
| [Oberfläche](src/ui/ui.ts) und [Audio](src/game/audio.ts) | Menüs, HUD, Einführung, Einstellungen und kurze synthetische Rückmeldungen. Das HUD wird bei Aktionen und ansonsten höchstens rund zwölfmal pro Sekunde aktualisiert. |

## Welt und Koordinaten

Die bearbeitbare Insel belegt X und Z zwischen −128 und 127 und Y zwischen 0 und 95. Die unterste Schicht ist Grundgestein. Die Chunkkoordinate ist `floor(welt / 16)`, die lokale Koordinate ist `welt - chunk × 16`. Weltkoordinate −1 gehört damit zu Chunk −1 und Position 15. Ungeladene Inselzellen halten Spieler auf. Außerhalb liefert die Welt Wasser, Meeresboden und Luft direkt aus einem konstanten Höhenprofil. Sicht und Kollision lesen die Zellregistry unabhängig vom Mesh.

Der Generator mischt großräumige Höhen, Hügel, kleine Variationen, ein Seebecken und einen Felsrücken. Der Startbereich enthält erreichbares Holz und einen nahe gelegenen Leuchterzgang unter den Koordinaten X 3–4 und Z 2–3. Jeder Baum gehört zu einem festen Stammanker in Weltkoordinaten. Spalten berücksichtigen alle Kronen, die ihren Bereich schneiden. Der Startbildschirm zeigt eine eigene Kamerafahrt durch die generierte Vorschau.

Die Spielerposition liegt an den Füßen. Die AABB misst 0,60 × 1,78 × 0,60 Blöcke, die Augenhöhe beträgt 1,62 Blöcke. Achsenweise Teilschritte mit Grenzsuche verhindern das Durchqueren fester Zellen und erlauben Wandgleiten. Wasser lässt Aufschwimmen und Herausspringen zu. Bei exakt auf einer Voxel-Ecke liegendem Strahl schreitet DDA auf allen betroffenen Achsen fort und verwendet X vor Y vor Z als Eintrittsfläche.

## Beleuchtung und Wasser

Der realistische Grafikmodus nutzt physikalisch basierte Blockmaterialien mit prozeduralen Normalen- und Rauheitskarten. Der Sonnenschatten nutzt eine auf den Sichtbereich ausgerichtete und weich gefilterte Shadowmap. Sichtbares Wasser verwendet eine gemeinsame, auf die Wasserhöhe beschnittene gespiegelte Kamera. Der Reflexionspuffer ist auf 768 × 432 Pixel und 30 Aktualisierungen pro Sekunde begrenzt. Der Wassershader kombiniert die Reflexion mit winkelabhängiger Fresnel-Gewichtung, berechneter Wassertiefe und animierten Normalen. Himmel, Sonnenlicht und Nebel folgen der Weltzeit. [Three.js-Materialreferenz](https://threejs.org/docs/pages/MeshStandardMaterial.html) · [Three.js-Schattenreferenz](https://threejs.org/manual/pages/shadows.html)

Die Materialmuster liefern jeweils Farbe, Oberflächenhöhe, Rauheit und gegebenenfalls Emission. Aus der Oberflächenhöhe entstehen die Normalenkarten. Die Atlasfelder haben eigene, umlaufende Ränder. Die Mipmap-Kette endet, solange jedes Feld mindestens ein Pixel Rand behält. Eine sanfte Farbvariation aus Weltkoordinaten läuft über die Chunkgrenzen hinweg. [Three.js-Texturfilter](https://threejs.org/manual/pages/textures.html)

Die Mesh-Worker erzeugen aus offenen Wiesenoberflächen deterministische Halmdaten. Instanzgeometrie bündelt die Halme pro Abschnitt. Der Vertex-Shader hält die Wurzeln fest und biegt die Spitzen über räumlich zusammenhängende Böen. Beide Grafikprofile blenden die Geometrie in der Ferne aus.

Die Flüssigkeitssimulation bearbeitet betroffene Zellen in diskreten Zehntelsekundenschritten. Flüssigkeit fällt zuerst und verteilt ihr Volumen seitlich. Eine begrenzte Suche durch gesättigte Zellen gleicht Wasserstände verbundener Becken an. Jede Übertragung belastet die abgebende Zelle um dieselbe Wassermenge. Eine generierte oder gesetzte volle Zelle kann sich vollständig leeren. Der äußere Ozean liegt außerhalb der Simulation. Eine Platzierung in Wasser sucht vorab nach freiem Volumen im verbundenen Bereich. Die Mesher verwenden pro Zelle 64 Volumenstufen für Wasseroberfläche und Strömung. Die Flüssigkeitsdaten bleiben beim Entladen der Chunks erhalten.

Die Blockschwerkraft prüft veränderte oder neu geladene Zellen. Sie sucht über gemeinsame Flächen nach einer Abstützung und verschiebt ungestützte Blöcke schrittweise nach unten. Unbekannte Nachbarchunks verzögern die Entscheidung bis zum Laden. Blöcke verdrängen Wasser beim Fallen. Spieler in der Zielzelle verzögern eine Bewegung.

Der Küstengenerator blendet das Inselrelief in eine gerundete Sandbank und den Meeresboden über. Kameranahe Streifen aus Wasser und Sand ergänzen die geladenen Inselchunks bis zum Horizont. Das Meer jenseits der Baugrenze belegt dabei keine Chunks. Im Sammelmodus werden die Schonzeit und der Lebensverlust beim Schwimmen außerhalb der Insel über den Simulationsschritt gesteuert.

Ausgewählte Werkzeuge werden als GLB nachgeladen und nach der Welt mit einer eigenen Kamera gerendert. Lagerfeuer teilen sich ein instanziertes Modell pro Chunkabschnitt. Die Feuersimulation läuft alle 0,5 Sekunden auf einer Liste aktiver Brennstellen. Der Renderer erhält die nächstgelegenen Stellen und erzeugt Flammen, Funken, Rauch und warmes Flackerlicht mit einem gemeinsamen Partikelpuffer.

## Streaming und Fortschritt

Die Sichtweite ist ein quadratischer Radius von zwei bis sechs Spalten um den Spieler. Spalten außerhalb des Radius sowie ihre GPU-Geometrien werden entladen. Eine Randänderung, das Eintreffen eines Nachbarn und sein Entladen invalidieren die betroffenen Meshes. Aufträge tragen Welt-ID und Spaltenrevision. Worker erhalten Kopien der Spaltendaten als übertragbare Puffer, die aktive Welt behält ihren eigenen Speicher.

Ein Delta verwendet ein 32-Bit-Wort. Blockdeltas enthalten die lineare Zelladresse und in den unteren vier Bits die stabile Block-ID. Luft hat ID 0. Wird der generierte Ausgangsblock wiederhergestellt, entfällt das Delta. Das höchste Bit markiert Wasserdeltas. Hier stehen die Gewässerstufe und die Zelladresse in separaten Bitfeldern. Die Stufe 0 markiert eine entleerte, ursprünglich gefüllte Zelle. Beim Laden werden beide Deltatypen nach der Generierung auf die betroffene Spalte angewendet. Brennstellen speichern zusätzlich Zelladresse, Brennstoff-ID und verbleibende Simulationsschritte im selben Datensatz. Neue Welten verwenden Generatorversion 3 mit vier Baumformen. Version 2 bleibt für bestehende Welten verfügbar. Ein Spielstand aus Generatorversion 1 wird mit seinem Seed und seinen Blockänderungen auf die Küstenbasis der Version 2 übernommen.

## Mehrspieler

Der optionale [Node-Server](server/index.ts) liefert den statischen Build und einen WebSocket pro Teilnehmer aus. Der [Raum](server/room.ts) besitzt die maßgebliche Welt, Feuer und Tageszeit. Er prüft die zulässigen Gegenstände, berechnet den Zielstrahl mit derselben Abbau- und Platzierungslogik und verteilt bestätigte Blockänderungen. Die Spielfigur bewegt sich im Browser. Eingaben und Raumzustände werden ungefähr 20-mal pro Sekunde übertragen. Räume sind für kooperatives Bauen mit Personen gedacht, die den Code erhalten haben. Es gibt keine Konten.

Ein beitretender Browser erhält Seed, Generatorversion und die kompakten Raumdeltas. Der Server berechnet fallende Blöcke und Wasserstände. Teilnehmer erhalten Blockereignisse und gesammelte Wasseränderungen auch für noch entladene Spalten. Die [Raumspeicherung](server/room-store.ts) schreibt versionierte JSON-Datensätze atomar auf den Server. Die [Figurendarstellung](src/render/avatars.ts) interpoliert Position und Blickrichtung der Mitspieler und überblendet die Blender-Clips. In der Drittpersonansicht benutzt die eigene Figur dieselben Clips.

Der Modus steht beim Anlegen des Raums fest. Frühere Raumdateien ohne Modus stehen für freies Bauen. Im Survival besitzt der Raum pro Spieler ein eigenes Inventar. Gehaltene Abbauaktionen laufen im Servertakt und enden bei ausbleibenden Eingaben. Der Server prüft ausgewählten Inventarplatz, Werkbank, Rezepte und Platzierung. Er speichert Inventare und Blockänderungen im selben Raumdatensatz. Der Browser speichert für Raum und Spielernamen einen zufälligen Wiederbeitrittsschlüssel. Der Server verwendet dessen Hash im Spielstand und sendet Inventardaten ausschließlich an den jeweiligen Spieler.
