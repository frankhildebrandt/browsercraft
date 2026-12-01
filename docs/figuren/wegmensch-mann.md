# Wegmensch · Kartenbote

Der Kartenbote trägt eine krappfarbene Leinentunika über einer schiefergrauen Wollhose. Ein Knochenknebel schließt den Ausschnitt. Die flache Tasche sitzt an der linken Hüfte, die Gamaschen reichen bis unter die Waden. Die Figur dient als menschliche Größenreferenz für die anderen Völker.

![Entwurf des Kartenboten mit Kopfstudien und Stoffproben](../../tools/blender/textures/wegmensch/konzept-0/turnaround.png)

## Kopf und Körper

Der Spielkörper besitzt einen eigenen UV-Atlas für Haut, Tunika, Hose und Leder. Der bereits modellierte Kopf sitzt am Kopfgelenk. Seine acht Frisuren und vier Bärte verwenden die lokalen Koordinaten der ursprünglichen Skulptur. Damit passen auch die Gesichtsmorphs, der Lidschlag und die wählbaren Gesichtszeichnungen weiterhin auf Nasenrücken, Lider und Wangen. Die Stoppelwahl verwendet die Bereichskarte des Gesichts. Eine Frisur oder ein Bart mit Volumen erhält ein eigenes Mesh.

![Lehmstudie aus vier Richtungen](../szenenbilder/wegmensch-mann/lehm.png)

[Nahansicht von vorn](../szenenbilder/wegmensch-mann/nah-vorne.png) · [Nahansicht im Profil](../szenenbilder/wegmensch-mann/nah-seite.png) · [Vier Übermalungen und Konturmessungen](../../tools/blender/textures/wegmensch/uebermalt-0/README.md)

## Spielansichten

Die Werkstatt lädt den Kartenboten mit `npm run scene -- wegmensch-mann --view drehung`. Im Spiel aktiviert `?heldenfiguren` seine Außenansicht. Die Editorvorschau und beide Ich-Hände verwenden die Spielassets derselben Figur.

![Kartenbote von vorn, schräg und hinten mit separatem Porträt](../szenenbilder/wegmensch-mann/spielansichten.png)

[Bisheriger und neuer Körper bei gleicher Kamera](../szenenbilder/wegmensch-mann/vergleich.png) · [Wegmensch-Frau, Kartenbote und Auerochse](../szenenbilder/wegmensch-mann/gruppe.png) · [20-m-Ansicht](../szenenbilder/wegmensch-mann/distanz.png) · [Schattenriss](../szenenbilder/wegmensch-mann/silhouette.png)

[Kleidungsfarben](../szenenbilder/wegmensch-mann/kleidung.png) · [Hauttöne an Gesicht und Händen](../szenenbilder/wegmensch-mann/hauttoene.png) · [Vier Editorvarianten](../szenenbilder/wegmensch-mann/editor.png) · [Dieselben Codes im Spiel](../szenenbilder/wegmensch-mann/merkmale.png) · [Ich-Hände](../szenenbilder/wegmensch-mann/ich-haende.png)

[Gehen](../szenenbilder/wegmensch-mann/gehen.png) · [Laufen, Springen, Schwimmen und Arbeiten](../szenenbilder/wegmensch-mann/bewegungen.png) · [Abendlicht](../szenenbilder/wegmensch-mann/abend.png)

In der 20-m-Aufnahme bei 960 × 540 Pixeln misst der Kartenbote 18 × 32 Pixel. Schulterlinie und ausgestellter Tunikasaum bestimmen den Schattenriss. Beim Gehen und Laufen folgt die Tasche dem Gürtel. Die Abstandsprüfung über sechs Bewegungen ergab an der engsten Stelle beim Gehen 8,2 cm zwischen Hand bzw. Unterarm und Tasche.

Im Porträt wirken der geformte Brauenwulst und die einzelnen Bartbüschel gröber als das feine Gewebe der Tunika. Die Stirn und die Unterarme zeigen im selben Spiellicht den gewählten Hautton mit unterschiedlichen gemalten Schatten.

## Umfang im Spiel

| Messung am ausgelieferten Modell | Ergebnis |
| --- | ---: |
| Körper und Kopf | 7.294 + 4.688 = 11.982 Dreiecke |
| Eine Frisur, ein Bart | 2.099–2.100 bzw. 1.100 Dreiecke |
| Körper mit Bemalung, Normalmap und Bereichsmaske | 767.848 Byte |
| Kartenbote mit Seitenscheitel und Vollbart | 1.721.157 Byte |
| Größte Kombination bei leerem Cache | 1.732.769 Byte |
| Bestand mit allen Frisur- und Bartdateien | 2.357.321 Byte |

Die frühere Figur lud beim ersten Erscheinen 27.400.585 Byte. Beim neuen Modell bleiben Haar- und Bartatlanten zwischen Figuren gemeinsam nutzbar. Die Haltung der Ich-Hände wechselt auf den UV-Koordinaten des Körperatlas. Zwei unabhängige Blender-Läufe lieferten für Körper-GLB und die drei Körpertexturen bytegleiche Dateien.
