# Auerochse · Mann

Der Auerochsen-Mann ist die Volksreferenz für beide Präsentationen. Von vorn bilden die hellen Leierhörner einen weiten Bogen über der breiten Schnauze. Im Profil krümmen sich die Hörner nach vorn. Die Mähne folgt dem Widerrist, unter dem Wickelrock sind die hohen Sprunggelenke und die gespaltenen Hufe sichtbar. Das Konzept verbindet Merkmale von Auerochse, Hochlandrind und Bison. [Ganzkörpertafel, Kopf und Farbproben](../../tools/blender/textures/auerochse/konzept-0/README.md)

![Lehmstudie aus vier Richtungen](../szenenbilder/auerochsen/lehm.png)

[Kopf und Brust von vorn](../szenenbilder/auerochsen/nah-vorne.png) · [Kopf und Widerrist im Profil](../szenenbilder/auerochsen/nah-seite.png)

## Bemalung und Editor

Die Farbwahl für Fell und Mähne erhält die Helligkeitsunterschiede der gemalten Strähnen. Die Oberteilfarbe tönt die gewebte Schärpe, die Hosenfarbe den Filz des Wickelrocks. Helle Schnauzenzeichnung, Leinenwickel und Knochenknebel behalten ihre Farbe. Die Frisurwahl steuert die Mähne, die Bartwahl die Spannweite und Krümmung der Hörner. [Merkmalsvertrag](ANLEITUNG.md#7-anpassbares-äußeres)

![Vier Übermalungen für die Projektion auf das Spielmesh](../../tools/blender/textures/auerochse/uebermalt-0/vorschau.png)

Hörner und Schnauze folgen dem Kopfgelenk beim Kopfdrehen und Armheben. Am Hals geht die Bindung in den Oberkörper über. Bei einer breiteren Kopfform wächst der Unterkiefer, der Widerrist behält seine Breite. Die Wahl der Mähnenform lässt die Ohren und Hornspitzen an ihrem Platz.

## Im Spiel

Links steht die Figur vor #67 (Stand `abd1dc4d`), rechts die überarbeitete Fassung. Beide Aufnahmen verwenden dieselbe Kamera, Tageszeit und Farbwahl. Auf Höhe des Oberarms zeigt sich, wie eng die Mähne jetzt am Rücken anliegt.

![Vergleich des Rückenprofils bei Tageslicht](../szenenbilder/auerochsen/profilvergleich.png)

![Auerochsen-Mann zwischen beiden Wegmenschen](../szenenbilder/auerochsen/gruppe.png)

[Vier Spielansichten](../szenenbilder/auerochsen/spielansichten.png) · [Gehen](../szenenbilder/auerochsen/gehen.png) · [Abendlicht](../szenenbilder/auerochsen/abend.png) · [Bewegungen](../szenenbilder/auerochsen/bewegungen.png) · [Editorvarianten](../szenenbilder/auerochsen/editor.png)

Die Werkstatt zeigt die Figur mit `npm run scene -- auerochsen --view profil`. In der frontalen Ansicht `distanz` nimmt die Figur bei 960 × 540 Pixeln und 20 m Entfernung 22 × 37 Pixel ein. Der Schattenriss ergibt sich aus zwei identischen Aufnahmen mit und ohne Figur. [Spielbild aus 20 m](../szenenbilder/auerochsen/distanz.png) · [Schattenriss](../szenenbilder/auerochsen/silhouette.png)

## Abnahme

Das Spielmesh hat 11.060 Dreiecke und 15 Gelenke. GLB, Bemalung, Normalen und Farbmaske belegen zusammen 1.537.215 Byte. In allen vier Ansichten liegt die Übereinstimmung der gemalten Kontur mit ihrer Vorlage über 99,99 %. [Messwerte je Ansicht](../../tools/blender/textures/auerochse/uebermalt-0/README.md)

Beim Laufen folgen die Handgelenke den Armen und der Wickelrock den Beinen. Bei voller Schrittlänge dehnt sich unter dem Gürtel eine innere Beckenkante. Die Fesselbüschel bleiben auch bei weit gespreizten Hufen am jeweiligen Bein. Die Schwanzquaste folgt der Hüfte. Das Nachschwingen ist Gegenstand von [#55](https://github.com/frankhildebrandt/browsercraft/issues/55).
