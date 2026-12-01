# Wegmensch · Übermalungen des Kartenboten

![Vier Ansichten des Kartenboten mit krappfarbener Tunika und seitlicher Gürteltasche](vorschau.png)

OpenAI ImageGen malte jede dieser vier Ansichten in einem eigenen Durchgang. Die erste Bildreferenz war jeweils die zugehörige orthografische Kameraaufnahme der Skulptur mit aufgesetztem Wechselkopf. Die zweite lieferte Farben und Materialproben. Auf der Frontansicht sitzt die Tasche rechts im Bild, im linken Profil sieht man ihre Klappe hinter der Hand. [Konzepttafel und Entwurf](../konzept-0/README.md)

## Von der Skulptur zum Körperatlas

Die Werkstatt exportiert die Kameras unter `.blender/wegmensch-0/vorlagen/`. Für die erste Bildreferenz wurden die RGB-Kanäle der jeweiligen Vorlage mit dem Exponenten 0,76 aufgehellt und mit ihrem Alphakanal auf neutrales Grau (154, 154, 154) gesetzt. Alle Eingaben und Übermalungen haben 1024 × 1536 Pixel.

Der angelegte Wechselkopf mit `Haar_2` und `Bart_4` gibt den vier Bildern die Lage von Kinn und Hals vor. Die Materialmaske jeder Kamera trennt den sichtbaren Körper von Kopf, Haar und Bart. Die Kante des gemalten Kragens folgt der Grenze zwischen Leinen (1) und der Kehle unter dem Wechselkopf (10). Dadurch bleibt die ockerfarbene Borte auf dem Stoff. Die Werkstatt projiziert passende Körpermaterialien in den Körperatlas. Das Spiel setzt den gewählten Kopf, die Frisur und den Bart aus ihren eigenen Modellen und Atlanten an das Kopfgelenk.

## Silhouettenprüfung

Die farbige Figur wurde über ihren Abstand zum grauen Hintergrund segmentiert. Nach dem Abgleich der umschließenden Rechtecke wurden die gemalten Konturen auf drei Auflösungsstufen mit den Abständen zur endgültigen Modellkontur ausgerichtet. Für die geglätteten Übergänge an Handgelenken und Hals wurden die vier ursprünglichen Malereien erneut auf die geänderten Vorlagen gelegt. Dieselbe lokale Verschiebung wurde auf die gemalten Farbwerte angewendet. Die ersten beiden Spalten vergleichen die segmentierte Farbe mit der Modellmaske bei mindestens 50 % Deckung. Die IoU ist der Flächenanteil der Schnittmenge an der Vereinigung beider Silhouetten.

| Ansicht | Nach Größen- und Lageabgleich | Nach Konturausrichtung | Fertiges RGB laut Werkstatt |
| --- | ---: | ---: | ---: |
| Vorne | 97,7087 % | 99,6664 % | 100,0000 % |
| Links | 97,0790 % | 99,6939 % | 100,0000 % |
| Hinten | 96,2731 % | 99,6917 % | 100,0000 % |
| Rechts | 97,5492 % | 99,6842 % | 100,0000 % |

Für die letzte Spalte wurde die Bildkante mit der nächstgelegenen Innenfarbe und der ursprünglichen Kantenglättung über Grau zusammengesetzt. `npm run blender -- tools/blender/figur.py check wegmensch` vergleicht jeden vom Grau abweichenden Pixel mit der gesamten Modellkontur einschließlich ihrer halbtransparenten Randpixel.

## Bildaufträge

Jeder Aufruf verwendete den folgenden gemeinsamen Text und, nach einer Leerzeile, den jeweiligen Kameraabsatz.

```text
Production texture paintover for orthographic projection onto an original game character. Image 1 is the exact camera-space sculpt to paint directly over. Image 2 is the artist's original model sheet for the character's materials, not a replacement pose or anatomy. Deliver one unlabelled single ortho view, exactly 1024 by 1536 portrait pixels. Lock the silhouette, extremities, scale, camera, stance, every gap and every material boundary to Image 1. Keep the actual sculpted face, nose, ears and jaw from Image 1 at their exact positions. The removable hairstyle or beard shown by the sculpt stays where it is; keep neck and hands the same skin colour. Follow the sculpt whenever the conceptual drawing differs. Preserve all fingers and the exact positions of both hips, elbows, knees and heels.

The man carries route maps for a damp upland farm district. Paint his sturdy practical clothes with readable hand-brushed planes and restrained surface grain. Tunic of matte madder-rust dyed flax linen: warm, brick-earth red below, softer worn highlights at sleeve turns, two thin rows of undyed straw-coloured stitches following the actual tunic hem and cuffs. Soft bone fastening at the neckline only if visible in Image 1. Plain dark brown leather belt and the short broad flap pouch on his anatomical left hip. Ink-slate grey wool trousers, dusty undecorated flax gaiters wound across the lower legs, brown leather walking shoes with creases at the toe and a dark sole. Subtle facial planes, natural sand-toned skin and the same weathered hands as the sculpt, with finer brushwork around the eyes and fingernails. Material seams wrap continuously around the 3D surfaces. Paint diffuse light coming from above the head with gentle occlusion, moderate contrast and enough brightness to feel alive in daylight. Surround the subject with exactly flat RGB 154,154,154 neutral grey, also in gaps between limbs. No cast shadow, ground, props added to the hands, lettering, decorative border, panel grid, specular rim or side lighting. Paint just this camera.
```

### Vorne

```text
Straight front view. Keep the head centered over the existing collar opening and the shoulder span exactly as rendered. Match the neckline, paler bone closure, belt buckle and lateral pouch placement of the model. Follow the existing sleeve ends and keep the bare forearms, hands and knees at their current coordinates. No additional pouches or fastenings.
```

### Links

```text
Strict left side of the man, facing image left, the same side as the anatomically left belt pouch. Paint the actual foreground arm, silhouette of the face and the visible parts of the pouch behind the hand wherever the first image shows it. Match the same shoulder seam, stitch rows, gaiter wraps and sole colour.
```

### Hinten

```text
Rear view only. Show the back of the sculpted head and neck and the back panel of the tunic. Follow the waist folds, actual side of the single belt pouch, two stitch rows at the hem, loose back of the trousers, gaiter wraps and low heels. Keep the clean straight shoulder line. Do not introduce a chest closure, extra pouch or a face on the back of the head.
```

### Rechts

```text
Strict right side, the man is facing image right. Match the silhouette, forehead, one visible ear and near arm exactly. Follow the original camera's occlusion of the opposite hip; the single flap pouch belongs on the far hip and only its visible pixels are painted. Garment colours, narrow trim, smooth toe caps and sole thickness stay the same as the front and back.
```
