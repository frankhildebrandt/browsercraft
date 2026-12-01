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

## Fährfrau und Feldvermesserin

Die Fährfrau trägt dieselben Schnitte auf ihrer schmaleren Schulter und über der geteilten Arbeitsschürze. Bei der Feldvermesserin folgt der Kammhelm ihren Hornwurzeln. Am Hinterkopf verdecken Hut und Helm die Mähne bis zur Unterkante. Die sichtbare Nackenmähne schließt direkt dort an. Im Rückenvergleich der Feldvermesserin verschwanden damit sowohl der Felldurchstoß in der Kalotte als auch die Lücke unter dem Helmrand.

![Fährfrau und Feldvermesserin mit Reise- und Plattensatz und der Passform am Hinterkopf](../szenenbilder/heldenausruestung/frauen.webp)

## Werkstatt

```sh
npm run scene -- heldenausruestung --set satz=reise
npm run scene -- heldenausruestung --set satz=platte --view laufen
npm run scene -- heldenausruestung --set gestalt=frau --set satz=platte --view hinten
npm run scene -- heldenausruestung --set satz=platte --set platz=leftShoulder --view editor
```

`satz=ohne` zeigt dasselbe Paar in Grundkleidung. Für den Vergleich wurde vor und nach der Anpassung bei 1.440 × 900 Pixeln mit fester Kamera und Beleuchtung aufgenommen. Auf dem Integrationsstand `c492aa0f` ergaben alle 14 belegten Plätze dieselben Pixel wie die ungerüstete Kontrollaufnahme. Die folgenden Werte zählen Pixel mit geänderter Farbe in der Frontansicht. Die Bewegungsmatrix zeigt Gehen bei 0,26 Sekunden und Laufen bei 0,16 Sekunden.

| Referenzpaar | Reiseausrüstung | Plattenrüstung |
| --- | ---: | ---: |
| Kartenbote und Auerochsen-Mann | 86.781 | 100.372 |
| Fährfrau und Feldvermesserin | 77.732 | 87.474 |
