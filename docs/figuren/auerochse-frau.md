# Auerochsen-Frau

Die Feldvermesserin hat eine kurze Nackenmähne, eine breite Schnauze mit heller Zeichnung und schlanke, nach vorn gebogene Leierhörner. Ihre aufrechte Silhouette und die gespaltenen Hufe verbinden sie mit der [Volksreferenz](auerochse-mann.md). Die überlappende Wollweste und der seitlich offene Wickelrock sind ihre eigenen Kleidungsstücke.

![Entwurf der Feldvermesserin von vorn, im Profil und von hinten](../../tools/blender/textures/auerochse/konzept-1/turnaround.png)

[Kopf und zehn Materialproben](../../tools/blender/textures/auerochse/konzept-1/kopf-und-farbtafel.png) · [Bildaufträge und Herkunft](../../tools/blender/textures/auerochse/konzept-1/README.md)

## Von der Studie ins Spiel

![Lehmstudie aus vier Richtungen](../szenenbilder/auerochsen-frau/lehm.png)

Der Saum hat einen modellierten seitlichen Schlitz. Die Schulterpasse liegt über der Weste, die kurze Mähne endet oberhalb des Rückens. [Kopf und Kragen von vorn](../szenenbilder/auerochsen-frau/nah-vorne.png) · [Kopf und Hornbogen im Profil](../szenenbilder/auerochsen-frau/nah-seite.png)

![Übermalungen der vier orthografischen Vorlagen](../../tools/blender/textures/auerochse/uebermalt-1/vorschau.png)

Fell, Mähne, Weste und Rock tragen getrennte Farbmasken. Die helle Partie um das Maul, die pflaumenfarbene Schulterpasse und die Ockerborte am Rock behalten ihren gemalten Farbton.

## Im Editor und im Spiel

Die Vorschau lädt `auerochse-1` für die weibliche Präsentation des Auerochsenvolks. Im Spiel erscheint die Figur mit `?heldenfiguren`. Die Frisurwahl verändert die Mähne, die Bartwahl die Spannweite und Krümmung der Hörner. Die Werkstatt zeigt sie mit `npm run scene -- auerochsen-frau --view gruppe` zwischen Wegmensch und Auerochsen-Mann.

![Die Feldvermesserin zwischen den beiden Referenzfiguren](../szenenbilder/auerochsen-frau/gruppe.png)

[Front, Dreiviertel, Rücken und Gesicht](../szenenbilder/auerochsen-frau/spielansichten.png) · [Editorvarianten](../szenenbilder/auerochsen-frau/editor.png) · [Dieselben Charaktercodes im Spiel](../szenenbilder/auerochsen-frau/merkmale.png) · [Fellfarben](../szenenbilder/auerochsen-frau/fellfarben.png) · [Ich-Hände an Fackel und Stein](../szenenbilder/auerochsen-frau/ich-haende.png)

[Gehen](../szenenbilder/auerochsen-frau/gehen.png) · [Laufen, Springen, Schwimmen und Arbeiten](../szenenbilder/auerochsen-frau/bewegungen.png) · [Abendlicht](../szenenbilder/auerochsen-frau/abend.png) · [20-m-Ansicht](../szenenbilder/auerochsen-frau/distanz.png) · [Schattenriss](../szenenbilder/auerochsen-frau/silhouette.png)

In der frontalen Spielansicht aus 20 m Entfernung nimmt sie bei 960 × 540 Pixeln 19 × 39 Pixel ein. Der Mann misst mit derselben Kamera 22 × 37 Pixel. Die Hörner sind an ihren Spitzen im unskalierten Spielmesh 1,91 m hoch und spannen rund 72 cm. Beim Mann liegen diese Maße bei 1,83 m und 88 cm.

## Export und Bewegung

Das Spielmodell hat 11.087 Dreiecke und 15 Gelenke. GLB, Farbtextur, Normalmap und Farbmaske belegen zusammen 1.439.032 Byte. Die vier Übermalungen decken zwischen 99,9976 und 100 % ihrer jeweiligen Modellkontur ab. Bei der Projektion prüft jede Kamera, welches Material vor ihr liegt. So bleiben die hellen Leinenmanschetten auch bei eng anliegenden Armen von der Wollweste getrennt. Der Export packt überlappende UV-Flächen neu. In der fertigen UV-Karte überlappt keine der 9.983 Modellflächen. [Übermalungen und Einzelmessungen](../../tools/blender/textures/auerochse/uebermalt-1/README.md)

Bei weitem Laufschritt spannt der hintere Rock zwischen den Oberschenkeln. Die Hufe folgen ihren Beinen getrennt. Der Schwanz bewegt sich mit der Hüfte. Ein eigenes Schwanzgelenk ist Gegenstand von #55.
