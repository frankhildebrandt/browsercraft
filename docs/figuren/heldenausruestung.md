# Ausrüstung auf den Heldenfiguren

Der Kartenbote und der Auerochse tragen hier dieselben Gegenstände. Die Anprobe passt jeden Schnitt an die gewählte Figur an. Die linke Schulter des Auerochsen ist breiter, die Hufspitzen bleiben frei und die Hornwurzeln treten seitlich aus dem Helm. Die bemalte Grundkleidung behält an Ärmeln, Ausschnitt und Saum ihre gewählte Farbe.

![Vorher, Reiseausrüstung und Plattenrüstung im Spiel von vorn und hinten](../szenenbilder/heldenausruestung/vergleich.webp)

## Passform und Bewegung

Ein Bruststück folgt mehreren Rumpfquerschnitten. Am Hals und unter den Armen senkt sich sein Rand. Die Riemen von Rucksack und Schild laufen über die Schulter und folgen auch einem angelegten Brustpanzer. Oberschenkel, Knie, Schienbein und Fuß haben eigene Befestigungen. Deshalb folgt die Knieplatte dem Vorschritt, während die Sohle mit dem Fuß abrollt. Der Kurzumhang schwingt nach. Bei der Werkstattschürze hebt das vorschwingende Bein den Behang. [Passformvertrag für neue Figuren](ANLEITUNG.md#8-kleidung-und-rüstung)

![Reise- und Plattensatz im Gehen, Laufen und von beiden Seiten](../szenenbilder/heldenausruestung/bewegung.webp)

## Garderobe und Färbung

Der Editor und der Spielrenderer laden denselben Charaktercode. Der Reisesatz verwendet Kobalt, Kreide und Gold mit Rauten. Der Plattensatz verwendet Stein, Krapprot und Gold mit Sparren. An der rechten Körperseite zeigen Türkis und Gletscher die getrennte Belegung der paarigen Plätze. Im Katalog gibt es acht Muster. [Auswahl und Farben der Referenzsätze](../../tools/scenes/hero-equipment-samples.ts)

![Beide vollständigen Sätze im Charaktereditor](../szenenbilder/heldenausruestung/editor.webp)

![Kopf, Schultern, Brust, Taille und Rücken als einzeln angelegte Teile](../szenenbilder/heldenausruestung/auswahl-oben.webp)

![Beide Handgelenke, Hände, Beine und Füße als einzeln angelegte Teile](../szenenbilder/heldenausruestung/auswahl-unten.webp)

## Werkstatt

```sh
npm run scene -- heldenausruestung --set satz=reise
npm run scene -- heldenausruestung --set satz=platte --view laufen
npm run scene -- heldenausruestung --set satz=platte --set platz=leftShoulder --view editor
```

`satz=ohne` zeigt dieselben Figuren mit ihrer Grundkleidung. Für die Vergleichstafel wurden die Figuren bei 1.440 × 900 Pixeln mit fester Kamera und Beleuchtung aufgenommen. Vor der Anprobe war das Spielbild mit allen 14 belegten Plätzen pixelgleich mit dem ungerüsteten Kontrollbild. Die beiden neuen Ausrüstungssätze verändern in der Frontaufnahme 86.666 und 100.235 Pixel. Gehen ist bei 0,26 Sekunden, Laufen bei 0,16 Sekunden festgehalten. Die Referenzbilder verwenden den Auerochsen aus #110 und den Kartenboten aus #112.
