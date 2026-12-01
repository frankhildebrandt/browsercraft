# Wegmensch · Fährfrau

Die Fährfrau trägt einen tiefen Haarknoten und rollt ihre Leinenärmel bis unter die Ellbogen. Die geteilte Schürze lässt beim Einsteigen in die Fähre Platz für einen langen Schritt. Ihre Holzspule hängt an der rechten Hüfte. Die schmale helle Webkante an Weste und Schürzensaum findet sich auch auf der Tunika des [Kartenboten](wegmensch-mann.md).

![Entwurf der Fährfrau mit Vorder-, Seiten- und Rückenansicht sowie zwei Kopfstudien](../../tools/blender/textures/wegmensch/konzept-1/turnaround.png)

[Bildaufträge und Korrektur der Spulenposition](../../tools/blender/textures/wegmensch/konzept-1/README.md)

## Gesicht und Arbeitskleidung

Die eigene weibliche Kopfform ist die Grundlage für modellierte Wangen, Lider, Nase und Lippen. Der Kopf sitzt am gemeinsamen Kopfgelenk. Die acht Frisuren und vier Bartteile passen zu seinem Schädel und Kiefer. Die Stoppelwahl verwendet seine Bereichskarte. Die Werkstatt zeigt die Fährfrau mit Dutt und freiem Kinn.

![Lehmstudie aus vier Richtungen](../szenenbilder/wegmensch-frau/lehm.png)

[Kopf von vorn](../szenenbilder/wegmensch-frau/nah-vorne.png) · [Kopf und Kragen im Profil](../szenenbilder/wegmensch-frau/nah-seite.png) · [Vier Übermalungen und Konturprüfung](../../tools/blender/textures/wegmensch/uebermalt-1/README.md)

Die Schürze hat vorne und hinten einen Schlitz. Ihr Saum folgt dem jeweiligen Oberschenkel. Gürtel, Schlaufe und beide Holzscheiben der Seilspule bewegen sich zusammen mit dem Becken. Am Handgelenk haben Unterarm und Hand einen gemeinsamen Ring. Die Ich-Perspektive übernimmt dieselben Handflächen und UV-Koordinaten.

![Weiblicher und männlicher Wegmenschenkopf von vorn, schräg und im Profil](../szenenbilder/wegmensch-frau/kopfvergleich.png)

Oben trägt die Fährfrau ihren Dutt, unten der Kartenbote seinen Seitenscheitel. Beide Spielköpfe sind bei gleichem Licht ohne Bart gerendert. Am weiblichen Kopf folgen Lidkanten, Iris und Brauen dem modellierten Augenbereich.

## Im Spiel

`npm run scene -- wegmensch-frau --view gruppe` zeigt die Fährfrau neben dem Kartenboten und dem Auerochsen. Im Spiel aktiviert `?heldenfiguren` die Heldenfigur. Der Editor lädt den Körper und die zum Charaktercode gehörenden Kopfteile.

![Fährfrau von vorn, schräg und hinten sowie im Porträt](../szenenbilder/wegmensch-frau/spielansichten.png)

[Bisherige und neue Figur bei gleicher Kamera](../szenenbilder/wegmensch-frau/vergleich.png) · [Vergleich mit beiden Volksreferenzen](../szenenbilder/wegmensch-frau/gruppe.png) · [20-m-Ansicht](../szenenbilder/wegmensch-frau/distanz.png) · [Schattenriss](../szenenbilder/wegmensch-frau/silhouette.png)

[Kleidungsfarben](../szenenbilder/wegmensch-frau/kleidung.png) · [Vier Hauttöne](../szenenbilder/wegmensch-frau/hauttoene.png) · [Vier Varianten im Editor](../szenenbilder/wegmensch-frau/editor.png) · [Dieselben Codes im Spiel](../szenenbilder/wegmensch-frau/merkmale.png) · [Ich-Hände an Stein und Fackel](../szenenbilder/wegmensch-frau/ich-haende.png)

[Gehen](../szenenbilder/wegmensch-frau/gehen.png) · [Laufen, Springen, Schwimmen und Arbeiten](../szenenbilder/wegmensch-frau/bewegungen.png) · [Abendlicht](../szenenbilder/wegmensch-frau/abend.png)

Im 960 × 540 großen Spielbild misst der Schattenriss in 20 m Entfernung 14 × 31 Pixel. Die geteilte Schürze und die lockeren Hosenbeine geben dem Rumpf seine Form. Im nahen Profil bleibt der Ansatz des Dutts gröber als die gemalte Webkante am Kragen.

Die Bewegungsprüfung wertet 16 Zeitpunkte je Animation aus. Beim Gehen liegen Hand und Spule an der engsten Stelle 4,8 cm auseinander. Die Rolle behält ihre Form. Beim Arbeiten und Schwimmen dehnt sich der Leinenstoff in der Achsel sichtbar mit dem angehobenen Arm.

In der Arbeitsbewegung hob sich die Hand von der Hüfte, ihr Umriss blieb zuerst auf der Schürze sichtbar. Für den Bake werden die Schürzenbahnen separat beleuchtet. Wo eine Hand in allen nutzbaren Malansichten den Stoff verdeckt, setzt die Projektion die benachbarten Pinselstriche auf derselben Saumhöhe fort. Unterhalb der Spule bleibt eine kurze kantige Abdunklung. [Schürze mit erhobenen Armen, links nach der Korrektur](../szenenbilder/wegmensch-frau/schuerze.png)

## Umfang im Spiel

Bei einem leeren Cache lädt der Editor zuerst Körper, Kopf und deren Karten. Zur gewählten Frisur und zum Bart kommen die jeweiligen Modelle und der gemeinsame Haaratlas hinzu. Die frühere Figur übertrug dabei 4.431.485 Byte. Beide Grundkörper der Wegmenschen verwenden denselben Export für die Ärmel und denselben UV-Packer. Beim erneuten Export des Kartenboten waren sein Körper-GLB sowie Bemalung, Normalmap und Bereichsmaske bytegleich mit den Dateien in #112.

| Messung am ausgelieferten Modell | Ergebnis |
| --- | ---: |
| Körper und Kopf | 7.280 + 4.690 = 11.970 Dreiecke |
| Eine Frisur, ein Bart | 2.099–2.100 bzw. 1.100 Dreiecke |
| Körper mit Bemalung, Normalmap und Bereichsmaske | 854.005 Byte |
| Kahl und ohne Bart | 1.161.767 Byte |
| Fährfrau mit tiefem Dutt | 1.606.869 Byte |
| Größte Kombination bei leerem Cache | 1.666.665 Byte |
| Bestand mit allen Haar- und Bartteilen | 2.287.445 Byte |

Beim Reimport in Blender gab es auf Körper, Kopf und allen zwölf Wahlteilen keine überlappenden UV-Flächen. Ein zweiter vollständiger Kopfexport erzeugte alle 18 Dateien bytegleich. Der zweite vollständige Export lieferte das Körper-GLB und die drei Körpertexturen ebenfalls bytegleich.
