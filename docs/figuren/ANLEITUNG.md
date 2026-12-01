# Figuren-Neuaufbau: Anleitung für Agents

Diese Anleitung gilt für alle Tickets mit dem Label `figuren`. Lies sie vollständig, bevor du anfängst. Dein Ticket beschreibt, *was* du baust. Hier steht, *wie* das in Browsercraft geht und woran wir ein gutes Ergebnis erkennen.

## 1. Ziel

Alle 16 Völker bekommen in beiden Geschlechtern neue, handgemalte Figuren:

- **Stil:** moderat heroische Proportionen, klare Silhouetten, handgemalte Texturen mit weichem, gemaltem Licht.
- **Anpassbar:** Haut- und Fellfarbe, Haar, Bart, Hörner und weitere Merkmale lassen sich wie bisher im Editor wählen.
- **Ausrüstung:** Grundkleidung und Rüstung passen sichtbar auf jeden Körper.
- **Bewegung:** Die Figuren bewegen sich glaubwürdig mit den Animationen des Spiels.

Der Mann des Auerochsenvolks ist der erste Prototyp und die Referenz für Verfahren und Qualität. Bisher erscheinen die neuen Figuren nur mit `?heldenfiguren` in der Adresse. Wenn alle Völker fertig sind, ersetzen sie die alten Baukastenfiguren.

Referenzbilder des Prototyps:
- [Konzept](../../tools/blender/textures/auerochse/konzept-0/turnaround.png)
- [Spielansicht des Prototyps](../szenenbilder/auerochsen/nachher.png)
- [Übermalung](../../tools/blender/textures/auerochse/uebermalt-0/vorschau.png)
- [Auerochsen-Mann als Volksreferenz mit Lehmstudie und Spielansichten](auerochse-mann.md)
- [Auerochsen-Frau mit Wickelweste und schmalen Leierhörnern](auerochse-frau.md)

Die Übersicht aller Tickets ist [#89](https://github.com/frankhildebrandt/browsercraft/issues/89). In dieser Anleitung stehen die Basistickets kurz als B1 bis B6:

| Kürzel | Ticket | Thema |
| --- | --- | --- |
| B1 | [#51](https://github.com/frankhildebrandt/browsercraft/issues/51) | Baukasten aus der Auerochsen-Pipeline |
| B2 | [#52](https://github.com/frankhildebrandt/browsercraft/issues/52) | Tönbare Bemalung und Texturbudget |
| B3 | [#53](https://github.com/frankhildebrandt/browsercraft/issues/53) | Anpassbares Äußeres: Merkmalsvertrag und Editorvorschau |
| B4 | [#54](https://github.com/frankhildebrandt/browsercraft/issues/54) | Kleidung und Rüstung |
| B5 | [#55](https://github.com/frankhildebrandt/browsercraft/issues/55) | Bewegungen |
| B6 | [#56](https://github.com/frankhildebrandt/browsercraft/issues/56) | Heldenfiguren werden Standard |

## 2. Bevor du anfängst

1. **Pflichtlektüre:**
   - [AGENTS.md](../../AGENTS.md)
   - [CLEAN_ROOM.md](../CLEAN_ROOM.md)
   - der Abschnitt zu den Heldenfiguren und zum Auerochsenvolk in [tools/blender/README.md](../../tools/blender/README.md)
   - [hero-figure.ts](../../src/render/characters/hero-figure.ts)
2. **Abhängigkeiten:** Prüfe, ob die Tickets aus dem Abschnitt „Abhängigkeiten“ deines Tickets geschlossen sind. Wenn nicht, arbeite nicht auf Vorrat, sondern kommentiere im Ticket.
3. **Bestehende Figur:** Sieh dir die alte Baukastenfigur deines Volks an, mit `npm run scene -- figurenschau` oder im Spiel. Ihre Merkmale stehen in [catalog.ts](../../src/characters/catalog.ts): Beschreibung, Maßstab und Breite. Die neue Figur muss das Volk wiedererkennbar halten.
4. **Unklarheiten:** Frag im Ticket nach, bevor du Annahmen triffst. Wenn du bei Designfragen mit großer Tragweite selbst entscheidest, begründe es in der PR-Beschreibung.

## 3. Stil

| Merkmal | So soll es sein |
| --- | --- |
| Proportionen | Moderat heroisch: Schultern und Hände etwas größer, klare Taille. Keine Karikatur und keine Bodybuilder. |
| Silhouette | Volk, Geschlecht und Kleidung sind auf 20 m Entfernung als Schattenriss erkennbar: Hörner, Ohren, Mähne, Rocksaum, Schwanz. |
| Formen | Große, ruhige Flächen. Details wie Strähnen, Nähte, Muskelzeichnung und Schuppen sind gemalt, nicht modelliert. |
| Malerei | Handgemalter Look: sichtbare, saubere Pinselstriche, Licht weich von oben, kühlere Schatten, wärmere Lichter. Kein Fotorealismus. |
| Farbe | Erdige, leicht gesättigte Paletten, je Volk eine eigene Grundstimmung. |
| Frauen | Gleiche Volksidentität und gleicher Heldenmaßstab, eigene Silhouette über Proportionen, Frisuren und Kleidung. Nicht sexualisiert: keine Rüstung, die nur Haut zeigt, und keine übertriebenen Formen. Tiervölker bleiben anatomisch stimmig, zum Beispiel haben Auerochsen-Frauen ebenfalls Hörner. |

## 4. Clean Room (nicht verhandelbar)

- **Eigene Entwürfe:** Jedes Volk ist ein eigener Entwurf. Vorlagen sind reale Tiere, Pflanzen, Gesteine, Anatomie und historische Kleidung. Bestehende Spiele, Filme, Marken und deren Völker sind keine Vorlage.
- **Verbotene Merkmale:** Jedes Volksticket listet sie auf. Sie stehen dort, weil das Volk einem bekannten Spielvolk ähnelt. Halte Abstand in Form, Farbe, Kleidung und Kultur.
- **Was ein Bildgenerator sehen darf:** nur eigene Texte, eigene Renderings und eigene Konzeptbilder, niemals Screenshots oder Bilder aus anderen Spielen.
- **Prompts:** Sie nennen keine Spiele, Völker oder Marken, auch nicht als Verneinung. Formuliere also „eigener Entwurf“ und nicht „nicht wie X“.
- **Dokumentation:**
  - Jeder Bildordner bekommt eine README mit den exakten Prompts, dem Werkzeug und den Prüfergebnissen.
  - Jede Figur bekommt einen Absatz in `CLEAN_ROOM.md` mit Vorlagen und Herkunft, nach dem Muster des Auerochsenvolks.

## 5. Verfahren

Lege unter `tools/blender/` ein Modul `<figur>_spec.py` mit einer `SPEC` nach dem Muster von `auerochse_spec.py` an. Die Formfunktion liefert hochaufgelöste Teile und Spielhände. Die Werkstattszene exportiert `figureWorkshop(volksindex, präsentation)`.

Rufe `npm run blender -- tools/blender/figur.py <schritt> <figur>` mit study, export, guides, check oder paint auf. Export erzeugt bereits Vorlagen. Ergänze weitere Kamerarichtungen in `views`. Übermale jede Ansicht nach [Auftragsvorlage](../../tools/blender/textures/uebermal-auftrag.md) und prüfe vor der Projektion mit check die Silhouetten.

Alle Befehle laufen im Repository-Wurzelverzeichnis. Blender läuft ohne Oberfläche über `npm run blender -- <skript.py>`.

### 5.1 Konzept

- Lass ein Konzeptblatt malen:
  - orthografisch von vorn, von der linken Seite und von hinten, in neutraler A-Pose
  - dazu ein Kopfblatt von vorn und im Profil sowie eine Farbtafel ohne Beschriftung
- Wenn du Zugriff auf ein Bildmodell hast, nutze es. In T3 Code geht das über einen Kind-Thread mit `gpt-6.2-sol`, der Bildgenerierung kann.
- Ablage: `tools/blender/textures/<volk>/konzept/`, mit README.
- Prüfe das Konzept selbst:
  - Stimmen die Ansichten überein?
  - Fünf Finger beziehungsweise die Fingerzahl des Volks?
  - Keine Schrift?
  - Abstand zu den verbotenen Merkmalen?
- Zeig das Konzept im Ticket, bevor du modellierst.

### 5.2 Lehmstudie

- Modelliere in eigenen Modulen nach Vorbild von `auerochse_body.py`, `auerochse_fur.py` und `auerochse_garments.py`:
  - Körpermassen mit `Blob` aus [sculpt_forms.py](../../tools/blender/sculpt_forms.py), verschmolzen mit `fuse`
  - Kleidung als Schale des Körpers mit `shell` aus [hero_parts.py](../../tools/blender/hero_parts.py) oder als Röhre mit `lathe` aus `hero_garments.py`
  - Fell und Haar als Pelzschale mit zottigem Saum aus Büscheln (`lock` in [sculpt_clumps.py](../../tools/blender/sculpt_clumps.py))
- Das Studienskript rendert `lehm.png` (vorn, dreiviertel, Profil, hinten) und Nahansichten von Kopf und Brust nach `.blender/<volk>/`.
- Iteriere, bis die Silhouette in allen vier Ansichten trägt. Vergleiche dabei immer mit dem Konzept.

### 5.3 Spielmesh, Karten und Vorlagen

Das Exportskript (Muster: [figure_export.py](../../tools/blender/figure_export.py)) erledigt folgende Schritte:

1. Es legt eine Voxelhülle über Körper, Fell und Kleidung und reduziert sie aufs Dreiecksbudget. Dünne Teile wie Hörner, Schwanz und Ohrspitzen dezimiert es getrennt, damit die Hülle sie nicht verschluckt.
2. Es wickelt das Mesh ab. Gesicht und Hände bekommen mehr Texel.
3. Es backt Normal Map, Verdeckung, Kavitäten, Materialzonen, Position und Richtung nach `.blender/<volk>/karten.npz`.
4. Es bindet die Figur an das Spielskelett (`hero_rig.rig`). Teile, die nur einem Gelenk folgen sollen, etwa der Schwanz der Hüfte, setzt es mit `pin` fest.
5. Es schreibt `public/characters/<figur>.glb` und speichert die Normalen für den Malschritt in der Kartendatei.
6. Es rendert vier Farbvorlagen mit ihren Kameras (`figure_guides.py`): vorn, links, hinten und rechts, jeweils 1024 × 1536, orthografisch.

### 5.4 Übermalen

- Ein Bildmodell übermalt die vier Vorlagen im Stil des Konzepts. Vorlage für den Auftrag ist [uebermalt/README.md](../../tools/blender/textures/auerochse/uebermalt-0/README.md).
- Kontur und Pose dürfen sich nicht verschieben. Prüfe pro Ansicht den IoU gegen die Alphamaske der Vorlage. Er muss über 99 % liegen, sonst ausrichten oder neu malen.
- Licht nur weich von oben, ohne Seitenlicht und ohne Schlagschatten. Alle vier Ansichten brauchen gleiche Helligkeit und gleiche Farben.
- Ablage: `tools/blender/textures/<volk>/uebermalt/{vorne,links,hinten,rechts,vorschau}.png` mit README.

### 5.5 Projektion

- Das Malskript (Muster: [figure_paint.py](../../tools/blender/figure_paint.py)) projiziert die Gemälde über die Kameras zurück auf die UV-Map.
- Jedes Texel mischt die Ansichten, die es frontal sehen. Unsichtbare Stellen bekommen die Grundfarbe ihres Materials unter gemaltem Licht.
- Kontrolliere Achseln, Innenseiten der Beine, Unterseite des Kinns und den Scheitel. Wenn dort Flecken bleiben, ergänze nach Absprache weitere Ansichten.

### 5.6 Laufzeit

- Trage die Figur in die Tabelle `figures` in [hero-figure.ts](../../src/render/characters/hero-figure.ts) und in `heroFigureName` ein, test-first in [hero-figure.test.ts](../../tests/hero-figure.test.ts).
- Lege die Gelenkabstände in `RIGS` in [hero_body.py](../../tools/blender/hero_body.py) und in `figures` mit denselben Werten an.
- Lege eine Werkstattszene `scenes/<volk>.ts` nach dem Muster von [auerochsen.ts](../../scenes/auerochsen.ts) an. Rendern mit `npm run scene -- <volk> --view <ansicht> --out <ordner>`; außerhalb der Sandbox, eine Ansicht pro Aufruf.

## 6. Technische Verträge

Die Reihenfolge der Farben in `FigureSpec.colours` bestimmt die Materialcodes ab null. Zwischen Export und Projektion muss sie übereinstimmen. `rig` bezeichnet die Gelenktabelle (eigene Abstände über `joints`), `pins` enthält Paare aus Gelenkname und räumlicher Bedingung.

| Thema | Vertrag |
| --- | --- |
| Koordinaten | Blender: +Z oben, −Y vorn. Die linke Seite der Figur ist +X. |
| Gelenke | Die Höhen sind für alle Figuren gleich, damit die Bewegungsclips passen: Kopf 1,392, Oberkörper 0,975, Arm 1,278, Unterarm 1,048, Hand 0,924, Bein 0,828, Knie/Stiefel 0,437, Fuß 0,105. Nur die x-Abstände von Arm und Bein sind pro Figur frei. |
| Größe | Modelliert wird im Grundmaß. Die Laufzeit skaliert mit `folk.scale` und der Größenwahl des Editors (`characterBuild`). Kleine Völker sind kleiner skaliert, ihre eigenen Proportionen wie ein großer Kopf oder kurze Beine gehören ins Modell. |
| Dreiecke | Körper mit Kopf höchstens 12.000. Austauschbare Teile wie Frisuren oder Hörner je höchstens 2.500. |
| Texturen | In 2048² backen. Für die übermalte Figur die Bemalung als sRGB-WebP (1536², Qualität 86), die Normalen als Daten-WebP (1024², Qualität 90) und die Bereichsgewichte als verlustfreies RGBA-PNG (1024²) ausgeben. Ziel einschließlich GLB höchstens 2 MB. |
| Dateinamen | `public/characters/<volk>-<0\|1>.glb` und `-schatten.webp`, `-bereiche.png`, `-normal.webp`. 0 = Mann, 1 = Frau. Volksnamen ohne Umlaute und klein, etwa `auerochse`, `basaltzwerg`, `lichthain-elf`. |
| Schattentextur | Bei übermalten Körpern enthält RGB das Gemälde in sRGB. Die separaten Wegmenschen-Kopfmaterialien speichern die lineare Schattierung mit halbem Wert (Shader `× 2`). Die projizierten Körpertexturen sind deckend. Beim separaten Wegmenschenkopf liegt die Stoppelmaske im Alphakanal der Bereichskarte als 1 minus halbem Stoppelanteil. |
| Bereichstextur | R Haut/Fell, G Haar, B Oberteil, A 1 minus Hose/Rock. Materialnamen in `FigureSpec.regions` einem Kanal 0–3 zuweisen. Unzugewiesene Materialien bleiben fest. `fixed(material, position)` schützt gemalte Details innerhalb einer Zone mit Gewicht 0–1. |
| Code | Kleine Dateien, eine Aufgabe pro Modul, Funktionskopf-Kommentare auf Englisch, Bezeichner und Texte im Spiel auf Deutsch, wie im Repository üblich. Inline-Kommentare nur, wenn eine eigene Funktion es nicht klarer macht. |

### Tönung und Budget beim Auerochsen

Fell, Mähne, Schärpe und Rock beziehen ihre Farben aus Haut, Haar und den beiden Grundkleidungsfeldern. Für jeden Kanal vergleicht der Shader die Auswahl mit der linearen Standardfarbe des Volks bzw. Kleidungsstücks. Gleiche Farben ergeben den Faktor 1. Bei stärkerem Farbwechsel begrenzt eine weiche Kurve die Aufhellung. Die neue Farbe übernimmt die gemalte Helligkeitsstruktur. Hörner, Leder, Wickel, Rocksaum und Schnauzenspitze behalten ihre Bemalung.

Beim Prototyp aus #52 belegten Modell und drei Texturen zusammen 1.537.066 Byte. Die Werte der überarbeiteten Figur stehen bei der [Volksreferenz](auerochse-mann.md). Die Texturen benötigen dekodiert 17 MiB als RGBA8 bzw. rund 22,7 MiB mit Mipmaps. WebKit lud und dekodierte die drei lokalen Dateien parallel in 25 ms im Median (sieben Aufrufe, 22–120 ms, ohne Netzwerk und GPU-Upload). WebP nutzt den vorhandenen Browserdecoder. Gegenüber den verkleinerten unkomprimierten Vorlagen meldet cwebp 38,61 dB PSNR für die Bemalung und 31,61 dB für die Normalen. Die geringere Normalenauflösung kostet feines Relief.

Die Werkstattansicht `fellfarben` zeigt von links Rindenbraun, Ebenholz, Frostblau und Knochenweiß. Die mittleren Figuren tragen schneeweiße und tiefschwarze Mähnen. [Vergleich im Spielrenderer](../szenenbilder/auerochsen/fellfarben.png)

## 7. Anpassbares Äußeres

Dieser Vertrag gilt für beide Präsentationen aller Volkstickets. Die Zahlen sind Mindestzahlen einschließlich der neutralen Wahl. Reihenfolge und Bedeutung der gespeicherten Indizes folgen [catalog.ts](../../src/characters/catalog.ts).

| Editorfeld | Varianten | Umsetzung |
| --- | ---: | --- |
| presentation | 2 | Eigenes GLB mit passendem Skelett je Präsentation |
| body | 8 | Breiten- und Tiefenfaktoren von `characterBuild` relativ zur ausgewogenen Statur auf das gemeinsame Figuren-Rig anwenden |
| height | 5 | Gesamten Körper mit Größenwahl und Volksmaßstab skalieren |
| head | 6 | Schädelbreite und Kieferform gemeinsam morphen |
| hair | 9 | Gebundenes Teil `Haar_<Index>` auswählen, 0 ist die Grundform. Bei angewachsener Mähne Höhe und Breite morphen |
| beard | 6 | Grundform, Stoppelmaske und vier Meshes `Bart_2` bis `Bart_5`. Bei Hornträgern sechs Silhouetten aus Spannweite und Krümmung |
| eyes | 9 | Lidöffnung und Neigung morphen. Der Lidschlag erhält ein eigenes Gewicht und läuft unabhängig vom Bewegungsclip |
| brows | 6 | Brauenwulst formen, mit der Augenmimik kombinieren |
| nose | 5 | Breite und Höhe bzw. Vorsprung der Nasenspitze morphen |
| mouth | 8 | Breite, Mundwinkel und asymmetrische Hebung für Mimik morphen |
| markings | 8 | Unbemalt oder eines von sieben Maskenmotiven auf dem Gesicht. Die Maske verwendet Koordinaten der Ruhepose und folgt der Animation |
| traits | 3 | Relief der prägenden Gesichtszüge von dezent bis markant |
| skin | 24 | Haut-, Fell- oder Schalenbereich nach §6 tönen |
| hairColor, beardColor | je 16 | Haar/Mähne und Bart/Horn getrennt tönen |
| iris | 12 | Irisbereich mit der Augenpalette tönen |
| paint | 32 | Markierungsmaske mit dem gewählten Färbemittel einfärben |

### Entsprechungen der Völker

Die Kopfwahl steuert jeweils Schädel oder Schale, die Nasen- und Mundwahl die Form von Nase und Lippen bzw. Schnauze und Maul. Die rechte Spalte benennt das zusätzliche Relief für `traits`. Farben folgen der gewählten Entsprechung.

| Volk | Frisur | Bart | Relief |
| --- | --- | --- | --- |
| Wegmenschen | Kopfhaar | Bart | Nasenrücken und Brauen |
| Karruk | Kopfhaar | Kinnhaar | Hauer und Unterkiefer |
| Funklinge | Haarschopf | Kinnflaum | Ohren |
| Basaltzwerge | Kopfhaar | Barttracht | Kinn |
| Lichthain-Elfen | Kopfhaar | Kinnschmuck | Ohrspitzen |
| Auerochsenvolk | Mähnenform | Hornform | Nasenrücken und Brauenwulst |
| Grabwache | Scheitelplatten | Kinnplatten | Augenhöhlen |
| Sterngeweihte | Stirnhörner | Kinnzapfen | Hornstufen |
| Moorhauer | Haarkamm | Kinnhaar | Hauer |
| Stollenwichtel | Kopfschopf | Backenhaar | Schnauzenrücken |
| Dorngänger | Kopfhaar | Kinnfell | Hornbogen |
| Korallenleute | Flossenkamm | Kinnflossen | Kiemen |
| Glutschuppen | Stachelkamm | Kehlschuppen | Schnauzenplatten |
| Pilzhütler | Schirmkrone | Lamellensaum | Schirmstufen |
| Felsgeborene | Kristallkamm | Kinnkristalle | Schläfenfacetten |
| Dämmerluchse | Ohrpinsel und Scheitelfell | Backenfell | Wangen |

### Export und Abnahme

Die Wegmenschen-Frisuren und -Bärte entstehen in [hero_head_export.py](../../tools/blender/hero_head_export.py). Körpergebundene Wechselteile verwenden dieselben Gelenknamen und Ruhekoordinaten wie der Körper. Teile am modellierten Kopf verwenden dessen lokale Koordinaten. Für beide Referenzmänner erzeugt der Import relative Morph Targets aus den Landmarken der vorhandenen Skulpturen. Die Laufzeit teilt die Geometrie und setzt die Gewichte pro Figur. So kommen keine zusätzlichen Texturen oder Formdaten zum Download hinzu.

Die Werkstatt zeigt bei beiden Wegmenschen den gewählten Wechselkopf auf dem übermalten Körper. Die Ansichten `hauttoene` und `kleidung` verwenden dieselbe Kamera und dasselbe Licht. [Kartenbote](wegmensch-mann.md) · [Fährfrau](wegmensch-frau.md)

Eine neue Figurbeschreibung kann in `FigureSpec.shape_keys` eigene Formen liefern. Jeder Eintrag ordnet einem Namen aus [hero-morphs.ts](../../src/render/characters/hero-morphs.ts) eine Funktion zu, die für eine Ruheposition einen Verschiebungsvektor in lokalen Blender-Koordinaten liefert. Der Export legt die Keys nach der UV-Abwicklung auf dem fertigen Mesh an. `blink` bezeichnet vollständig geschlossene Lider. Materialmasken für Markierungen und Augen auf den Ruhekoordinaten des jeweiligen Gesichts platzieren.

Die Vorschau lädt die verfügbare Heldenfigur. Die Ich-Hand übernimmt UVs und Bemalung der Figur und die Griffpose aus der gemeinsamen Handform. Ein gewählter Handschuh folgt den Fingern dieser Pose. Im Spiel aktiviert bis B6 weiterhin `?heldenfiguren` die Außenansicht. Zur Abnahme dieselben Charaktercodes in Vorschau und Spiel vergleichen, einschließlich zweier gleichzeitig sichtbarer Figuren mit verschiedenen Gewichten.

[Variantenmatrix im Editor](../szenenbilder/figurenvarianten/editor.png) · [Variantenmatrix im Spiel](../szenenbilder/figurenvarianten/spiel.png)

## 8. Kleidung und Rüstung

Hemd und Hose sind Teil der Bemalung. Ihre Farben kommen aus `baseClothing`. Jeder Eintrag in `appearance.gear` wählt einen Schnitt sowie Grundfarbe, Musterfarbe, Besatz und Muster. `piece: 0` lässt den Platz frei. Der Charaktercode speichert beide Körperseiten getrennt. Bei einer Figur mit Blick nach +Z entspricht +X ihrer linken Seite. [Garderobenkatalog](../../src/characters/wardrobe.ts)

Die Anprobe misst das geladene Spielmesh in Metern, in der Ruhehaltung und mit den gewählten Gesichtsformen. Für jede Messung zählen nur Vertices, die überwiegend zu den angeforderten Gelenken gehören. Abstandsprofil, enge Bänder und Plattendetails folgen diesen Maßen. Aus dem vorhandenen Schnitt entsteht die Ausrüstung im Client. Sie teilt sich Material und Oberflächenstruktur mit der Garderobe. Änderungen an Größe und Körperbau skalieren Körper und Ausrüstung gemeinsam. Der Avatar und die Editorvorschau verwenden dieselbe Anprobe. [Passform am Spielmesh](../../src/render/characters/hero-gear-rig.ts)

| Körperstelle | Vertrag für neue Figuren |
| --- | --- |
| Kopf | Den Helm auf Stirn und Hinterkopf setzen. Augen, Schnauze und Hauer brauchen freie Sicht. Für Hörner und große Ohren Öffnungen an den tatsächlichen Ansätzen vorsehen. Bei einer Schirmkrone bleibt der Saum sichtbar, ein Stirnband oder geteiltes Kopfstück folgt der Unterseite der Krone. Unter einer geschlossenen Haube die bedeckten Haare zurücknehmen. Bart und freie Nackenmähne behalten ihre Form. |
| Oberkörper und Taille | Der Brustrand folgt Schlüsselbein und Achsel. Nur das vom geschlossenen Bruststück bedeckte Hemd im Farbkanal für Grundkleidung ausblenden. Ärmel und Saum behalten ihre eigene Farbe. Die Schürze sitzt an der Hüfte und gibt dem vorschwingenden Bein Platz. |
| Arme und Hände | Schulter, Unterarm und Hand erhalten getrennte Teile und folgen dem jeweiligen Gelenk. Handschuhe über die vorhandene Fingerform legen. Zehenartige Pfotenfinger, Vierfinger- und Grabhände behalten auch beim Greifen ihre Silhouette. Die Ich-Hand verwendet dieselbe Slotwahl. |
| Beine und Füße | Schalen für Oberschenkel, Knie, Schienbein und Fuß dürfen das benachbarte Gelenk beim Beugen freigeben. Geteilte Hufe und Pfoten brauchen eine offene Spitze. Die Weite eines einzelnen Beins am Bein messen, beim Auerochsen den zentralen Rock ausklammern. |
| Rücken | Tasche und Schild liegen am oberen Rücken an. Bei Schwänzen den Mantelsaum an der Wurzel teilen oder anheben. Taschen enden über dem Ansatz. Rückenstacheln benötigen einen freien Mittelstreifen, zusätzliche Flossen genügend Platz für ihren Ausschlag. |

Zur Abnahme beide Seiten einzeln belegen und dieselben Charaktercodes im Editor und im Spiel prüfen. Je Platz zwei unterschiedliche Schnitte mit drei erkennbaren Farben und zwei Mustern zeigen. Vorder-, Rück- und Profilansichten in Ruhe mit Gehen und Laufen vergleichen. Bei einem neuen Volk gehören dessen besondere Körperstellen zusätzlich als Nahaufnahme ins Volksticket. [Werkstatt, Bildmatrix und einzelne Ausrüstungsplätze](heldenausruestung.md)

## 9. Bewegung

Die Bewegungsclips kommen aus [character-motion.ts](../../src/render/characters/character-motion.ts), das Tempo pro Volk aus [motion-profiles.ts](../../src/render/characters/motion-profiles.ts). Wie Schwänze, Mähnen, Röcke und digitigrade Beine nachschwingen, regelt B5.

Volkstickets prüfen Stehen, Gehen, Laufen, Springen, Schwimmen und Arbeiten mit `npm run scene -- <volk> --set bewegung=<Bewegung>`. Folgende Fehler melden sie:
- Durchdringungen
- abreißende Teile
- falsch gebundene Teile, etwa Hörner, die der Schulter folgen

## 10. Erfahrungen aus dem Prototyp

| Problem | Ursache und Abhilfe |
| --- | --- |
| Eine männliche Brust wirkt wie eine Büste. | Getrennte oder tief sitzende Brustmuskeln. Besser: eine breite, flache obere Brustmasse, die in die Schultern übergeht. |
| Haar und Mähne sehen aus wie Blätter oder Federn. | Einzelbüschel, die abstehen. Besser: eine Pelzschale mit wenigen kräftigen Saumbüscheln. Die Strähnen malt die Textur. |
| Kanten am Rand einer Schale | Den Abstand der Schale zum Rand hin auf 0 auslaufen lassen, siehe `_head_fade` in `auerochse_fur.py`. |
| Ohren blähen sich auf. | Die Auswahl einer Schale schließt die Ohren ein. Ohren ausschließen. |
| Hornspitzen oder Schwanz verschwinden im Spielmesh. | Die Voxelhülle ist gröber als das Teil. Dünne Teile getrennt dezimieren (`THIN`). |
| Teile weit vom Skelett bewegen sich nicht. | Die Gewichte liefen früher ins Leere. `hero_rig.weights` misst inzwischen relativ zum nächsten Gelenk. Teile, die einem bestimmten Gelenk folgen sollen, mit `pin` festsetzen. |
| Übermalung verrutscht. | Bildmodelle verschieben Konturen. Mit dem IoU gegen die Vorlagenmaske prüfen und vor der Projektion ausrichten. |
| Die Werkstattszene bricht ab. | Szenen außerhalb der Sandbox und eine Ansicht pro Aufruf rendern. |

## 11. Abnahme

Ein Volksticket ist fertig, wenn:

1. **Konzept:** Konzept und Übermalung liegen mit README im Repository. Der `CLEAN_ROOM.md`-Absatz ist geschrieben.
2. **Skripte:** Studie, Export und Projektion laufen ohne Fehler durch. Die Laufzeiten stehen in [tools/blender/README.md](../../tools/blender/README.md).
3. **Budgets:** Die Budgets aus Abschnitt 6 sind eingehalten. Die Dreieckszahl steht im PR.
4. **Spiel:** Die Figur erscheint mit `?heldenfiguren` im Spiel, sowie in der Editorvorschau.
5. **Anpassung:** Alle Merkmale aus Abschnitt 7 wirken.
6. **Kleidung:** Grundkleidung ist bemalt und tönbar. Rüstung passt, sofern B4 gemergt ist.
7. **Prüfungen:** `npx tsc --noEmit -p .` und `npx vitest run tests/hero-figure.test.ts` sind grün, und die Tests zur Figurwahl sind ergänzt.
8. **Bilder im PR:**
   - `lehm.png`
   - Konzept- und Übermalungsvorschau
   - Spielszene in den Ansichten vorn, dreiviertel, nah und hinten
   - ein Bild beim Gehen
   - ein Bild bei Abendlicht
9. **Selbstkritik:** Der PR listet ehrlich, was noch nicht gut ist.

## 12. Arbeitsweise

- **Ein Ticket, ein PR:**
  - Branch-Name `figuren/<volk>-<mann|frau>` oder `figuren/<basis-thema>`
  - Ändere keine Dateien anderer Völker.
  - Gemeinsame Module änderst du nur, wenn dein Ticket es verlangt, und dann rückwärtskompatibel.
- **Test-first:** Laufzeitlogik wie die Figurwahl, die Tönung oder Gelenktabellen bekommt zuerst einen Test.
- **Commits:**
  - Nachrichten auf Englisch im Imperativ, wie in der Historie
  - Keine Geheimnisse, keine großen Zwischenstände
  - Nur Endergebnisse unter `public/` und `tools/blender/textures/`; alles andere landet unter `.blender/`, das ignoriert wird.
- **PR-Beschreibung:** auf Deutsch. Sie endet mit einem Transparenzhinweis, dass ein Agent den PR im Namen von Frank erstellt hat.
- **Kein Deployment:** Niemals ohne Franks ausdrückliches Go deployen.
