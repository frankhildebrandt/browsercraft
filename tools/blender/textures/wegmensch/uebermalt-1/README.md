# Wegmensch · Übermalungen der Fährfrau

![Fährfrau von vorn, von links, von hinten und von rechts](vorschau.png)

OpenAI ImageGen malte jede dieser vier Ansichten in einem eigenen Aufruf. Als erste Bildreferenz diente jeweils die passende orthografische Kameraaufnahme der Skulptur. Die zweite Referenz legte Leinen, Wolle, Leder, Holz und Hauttöne fest. Die Spule hängt an der rechten Hüfte der Fährfrau, im Frontbild links. [Konzepttafel und Bildauftrag](../konzept-1/README.md)

## Modell und Projektion

Die Werkstatt exportiert die Kameras unter `.blender/wegmensch-1/vorlagen/`. Für die erste Bildreferenz wurden die RGB-Kanäle der jeweiligen Vorlage mit dem Exponenten 0,76 aufgehellt und mit ihrem Alphakanal auf neutrales Grau (154, 154, 154) gesetzt. Alle Eingaben und Übermalungen haben 1024 × 1536 Pixel.

Der angelegte Wechselkopf mit der Knotenfrisur `Haar_6` gibt Blickrichtung, Haaransatz und Übergang zur Bluse vor. Die Materialmasken unterscheiden unter anderem Haut der Arme, Hals, Kopf, Haar, Wams, Leinen, Schürze, Holz und Seil. Das Spiel setzt den gewählten Kopf und die Frisur aus ihren eigenen Modellen und Atlanten an das Kopfgelenk.

Die gemalten Armlöcher, Fingerkuppen vor der Schürze und unteren Schürzenkanten wurden auch innerhalb der Silhouette auf die Materialgrenzen der Kamera ausgerichtet. Für den schmalen Stoffstreifen neben den Fingern wurden Pinselstriche von frei sichtbarem Stoff derselben Schürzenseite verwendet. In der Rückenansicht sieht man nur den schmalen Außenrand der Spule. Die verdeckte Stelle auf der Schürze übernimmt dafür Pinselstriche aus dem gegenüberliegenden Feld derselben Rückansicht. Die Kehle schließt mit den benachbarten gemalten Hauttönen an den modellierten Kopf an.

## Silhouettenprüfung

Die ersten drei Messungen vergleichen die vom Hintergrund getrennte Malerei mit der Modellkontur bei mindestens 50 % Deckung. Die IoU ist der Flächenanteil der Schnittmenge an der Vereinigung beider Silhouetten. Nach der ersten Messung wurden Größe und Position der umschließenden Rechtecke abgeglichen. Die lokale Ausrichtung verglich die Abstände zu den beiden Konturen auf drei Auflösungsstufen und verschob die gemalten Pixel mit denselben Werten.

| Ansicht | Originalgemälde | Nach Größen- und Lageabgleich | Nach Konturausrichtung | Fertiges RGB laut Werkstatt |
| --- | ---: | ---: | ---: | ---: |
| Vorne | 97,2809 % | 96,3652 % | 99,6066 % | 100,0000 % |
| Links | 95,9679 % | 95,9282 % | 99,6474 % | 99,9995 % |
| Hinten | 97,0824 % | 96,5750 % | 99,5671 % | 99,9987 % |
| Rechts | 95,8290 % | 95,9189 % | 99,6351 % | 99,9990 % |

Die letzte Messung enthält die ursprüngliche Kantenglättung der Kamera. Dazu wurde die Farbe der nächstgelegenen Innenpixel am Rand mit dem grauen Hintergrund verrechnet. `npm run blender -- tools/blender/figur.py check wegmensch_1` vergleicht jeden vom Grau abweichenden Pixel mit der gesamten Modellkontur einschließlich ihrer halbtransparenten Randpixel.

Zur Gegenprobe wurde die ausgelieferte WebP über die gebackenen Objektpositionen und Materialnummern zurück in alle vier Kameraansichten projiziert. Die Doppelborten folgen den Säumen von Wams und Schürze. In den Profilen bleibt das Leinen bis zum Ende der gerollten Ärmel sichtbar. In der Rückenansicht erscheint die Spule nur am äußeren Rand der rechten Hüfte. Zusätzlich wurden die Schürzendreiecke allein mit ihren Spiel-UVs gerendert. Wo Hand oder Spule in der Ruhepose den Stoff verdecken, setzt der Atlas sichtbare Pinselstriche derselben Schürzenhöhe fort. Sowohl im Sprung als auch bei der Arbeit mit erhobenen Händen zeigt die freigelegte Fläche durchgängiges Gewebe.

Mit Blender 5.2.4 LTS dauerte `check wegmensch_1` 3,46 s und `paint wegmensch_1` 9,79 s. Der erneute vollständige Export ergab identische SHA-256-Prüfsummen für Körpermodell, Farbtextur, Normalen- und Bereichskarte.

## Bildaufträge

Jeder Aufruf verwendete den gemeinsamen Text und, nach einer Leerzeile, den jeweiligen Kameraabsatz.

```text
Paint directly into the first image as the diffuse-colour projection source for an original 3D game character. Image 1 is the orthographic render to paint, including the exact section of every feature visible from this camera. Image 2 is our character concept sheet for the ferrywoman's materials, face and palette. Produce one single RGB portrait frame, 1024 × 1536. Trace the existing outer contours and the gaps exactly. Keep the original frame and coordinates even where the sheet differs: hairline and bun, eyes, mouth, neckline, waistcoat, shoulders, sleeve rolls, hands and all the individual fingers, hip-mounted spool, divided apron, knees, soles. Preserve the pose, proportions, garment boundaries and which surfaces occlude one another. Do not copy the posture or framing of the sheet.

She is an adult river ferry operator in her early forties. Keep the broad nose, rounded jaw, gently raised cheeks and expression of the sculpt, with a lightly weathered brow, warm hazel eyes and skin warmed by working outdoors. Brush dark chestnut strands back over the head following the sculpt and around the compact low knot. Paint golden ochre wool on the short waistcoat, warm unbleached linen on the blouse with rolled sleeves, a madder-red divided work apron, soft dark petrol-slate trousers, sage-grey calf wraps and creased brown leather boots. Keep two fine flax-coloured woven lines on the cloth side of the waistcoat V and the bottom hems of waistcoat and apron; a hairline of the wool ground colour should show along each outer edge. Use the plain narrow leather belt, small wooden closures and one compact wooden line-winding spool on her anatomical RIGHT where Image 1 shows them. Keep winding cord, spool flanges and the empty near hand distinct. Show woven cloth, soft wool, muted wood grain and plain worn leather in broad, readable hand-painted strokes with finer detail near face and hands. Diffuse soft overhead light, clear middle tones, gentle crevice shadows, consistent skin colour across face, neck and forearms. One perfectly flat RGB 154,154,154 grey background, including the spaces between limbs. No cast shadow, floor, lettering, props in hands, outline stroke, extra panel or dramatic sidelight.
```

### Vorne

```text
Direct front view. Show her relaxed face in exact registration with the eyes, mouth and nose of the first image. Follow the V-neck and its linen underlayer; use the three small flat wooden buttons exactly where Image 1 places them. The right-hip spool is on the viewer's LEFT. Keep each hand separate from the work apron and carry the two front apron hems to the existing center opening, with the trousers visible through the slit.
```

### Links

```text
Strict side view facing image LEFT, showing her anatomical left side. Preserve the sculpt's exact forehead, one eye, nose, lips, chin, visible ear and low bun in profile. The single spool belongs to the far hip; paint only parts that this camera actually sees and keep the near hand empty. Preserve the visible side of the blouse, waistcoat, apron panels and boots.
```

### Hinten

```text
Strict rear view. Show the back of her smoothed hair gathered into the low knot, visible nape and back of the waistcoat. The right-hip spool appears on the viewer's RIGHT wherever the first image shows it. Keep the back panel unbuttoned, preserve the back opening between apron panels and paint the backs of heels and the same narrow woven trim around the garment hems.
```

### Rechts

```text
Strict side view facing image RIGHT, showing her anatomical right side. Keep the one near eye, profile, ear and compact bun positioned by the sculpt. Paint the wooden spool hanging at the near hip in its actual rendered position. Show only the cord and wooden faces this angle reveals and preserve the foreground fingers and their occlusion of the spool and apron. Retain the same cloth, wraps and worn boot leather as the other views.
```
