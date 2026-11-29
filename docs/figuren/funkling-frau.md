# Funkling-Frau

Die Kupferschmiedin hat einen breiten Kopf mit seitlich abstehenden Ohrmuscheln. Der tief sitzende Haarknoten lässt die Ohren frei. Eine kurze zweigeteilte Lederschürze lässt in der Vorderansicht die Hosenbeine und im Profil die großen Hände erkennen. [Konzeptblatt und Bildauftrag](../../tools/blender/textures/funkling/konzept-1/README.md)

![Lehmstudie von vorn, schräg, im Profil und von hinten](../szenenbilder/funkling-frau/lehm.png)

[Gesicht und Weste von vorn](../szenenbilder/funkling-frau/nah-vorne.png) · [Ohrmuschel und Haarknoten im Profil](../szenenbilder/funkling-frau/nah-seite.png)

![Übermalung der vier Projektionsansichten](../../tools/blender/textures/funkling/uebermalt-1/vorschau.png)

## Gesicht

Die Lehmprofile zeigen von links nach rechts den ersten Entwurf, die Zwischenstudie mit längerem Nasenrücken und die endgültige kürzere Nase. In der letzten Fassung staffeln sich Brauen, Augenhöhle, Wange und Kinn in der Tiefe. Ober- und Unterlippe gehen in die zusammenhängende Gesichtsfläche über. Im unskalierten Spielmesh liegt die Nasenspitze in Blickrichtung rund 2,5 cm vor dem Wangenknochen. In der Zwischenstudie waren es 6,4 cm.

![Drei Modellstände in identischer Profilansicht](../szenenbilder/funkling-frau/gesichtsprofil-vergleich.png)

![Bemaltes Gesicht von vorn, schräg und im Profil](../szenenbilder/funkling-frau/gesicht.png)

## Spiel und Editor

Im Editor und im Spiel mit `?heldenfiguren` verwendet die weibliche Präsentation der Funklinge das gebundene Modell. Die Werkstatt ist mit `npm run scene -- funklinge --view gruppe` aufrufbar. Haut, Haar, Weste und Hose folgen den Editorfarben. Kupferverschlüsse und Lederschürze behalten ihre Materialfarben. Die Schürzenhälften folgen Hüfte und Oberschenkel. Die Handform ist separat an das jeweilige Handgelenk gebunden.

![Auerochse, Funkling-Frau und Wegmensch in der Werkstatt](../szenenbilder/funkling-frau/gruppe.png)

[Front, Dreiviertel, Nahansicht und Rücken](../szenenbilder/funkling-frau/spielansichten.png) · [Gehen](../szenenbilder/funkling-frau/gehen.png) · [Abendlicht](../szenenbilder/funkling-frau/abend.png)

Die neun Frisurwahlen teilen sich den Haaransatz. Für die kahle Variante folgt die Kopfhaut der darunterliegenden Schädelform. Zur Bartwahl gehören eine getönte Stoppelmaske und vier Formen für Kinnflaum und Schnurrbart. Das Ohrrelief verändert die Spitzen beider Ohrmuscheln. Schädel, Kiefer, Brauen, Lider, Nase und Mund bewegen sich über Morph Targets. Die folgenden Reihen zeigen dieselben vier Charaktercodes.

![Vier Varianten im Editor](../szenenbilder/funkling-frau/editor.png)

![Dieselben Varianten im Spiel](../szenenbilder/funkling-frau/merkmale.png)

## Abnahme

Der Körper hat 10.423 Dreiecke, jede Kopfhaut- oder Frisurvariante 905 und die vier Kinnflaumteile jeweils 160 bis 560. Das GLB und die drei Laufzeittexturen belegen zusammen 1.592.159 Byte. Die vier Projektionsansichten erreichen zwischen 99,9125 und 99,9740 % Silhouetten-IoU. [Messwerte und Bildauftrag](../../tools/blender/textures/funkling/uebermalt-1/README.md)

Auf 20 m zeichnet sich der breite Kopf mit seitlich abstehenden Ohren ab. Bei 960 × 540 Pixeln misst die Kontur rund 12 × 29 Pixel. Der Schattenriss entstand durch Differenz zweier Spielbilder mit derselben Kamera und Wetterzeit, einmal mit und einmal ohne Figur. Der Ausschnitt ist vierfach vergrößert. [Spielbild aus 20 m](../szenenbilder/funkling-frau/distanz.png) · [Schattenriss](../szenenbilder/funkling-frau/silhouette.png)

[Bewegungsstudie mit Laufen, Springen, Schwimmen und Arbeiten](../szenenbilder/funkling-frau/bewegungen.png). Im Nahbild bleiben der Übergang an der kahlen Stirn und der etwas tiefer gemalte Schürzensaum sichtbar. Die Anprobe der Ausrüstung folgt dem gemeinsamen Slot-System aus #54.
