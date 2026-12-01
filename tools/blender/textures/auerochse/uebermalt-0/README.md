# Auerochsenvolk – übermalte Projektionsansichten

Die Figur ist ein eigenständiger Entwurf für Browsercraft. Es wurden keine Screenshots anderer Spiele verwendet. Die vier RGB-PNGs messen jeweils 1024 × 1536 Pixel. `vorschau.png` zeigt vorn, links, hinten und rechts in dieser Reihenfolge, mit je 256 × 384 Pixeln pro Ansicht.

## Schulter und Fellfarbe vom 1. Dezember 2026

Für den neu geformten Widerrist entstand mit OpenAI ImageGen eine zweite Übermalung. Eingabe 1 war eine Tafel mit Ausschnitten der vier neuen Blender-Farbvorlagen. Eingabe 2 zeigte dieselben Ausschnitte der vier eigenen Prototypgemälde. Jeder Ausschnitt begann bei Pixel (128, 225) und maß 768 × 512 Pixel. Auf der Tafel standen vorn und links oben, hinten und rechts unten. Das Werkzeug gab keine Modellversion an.

```text
Use case: precise surface paintover for orthographic UV projection of an original game character. Image 1 is the exact cropped 2×2 modeling guide and edit target. Image 2 is the previous artist's painting and supplies brush language, identity, garments and details. Paint directly over IMAGE 1 on a 1536 by 1024 canvas split into identical 768 by 512 crops (front, left profile, back, right profile). Preserve every silhouette, crop, shoulder position, roll of the rust-red woven sash, eye, ear and snout position from image 1. Do not zoom out, recenter the subject or introduce panel dividers. Change the hide to muted bark brown with cool taupe undertones, the compact mane to dark neutral umber with narrow buff tips. Paint thick and short flowing fur following the slope from the nape into the shoulder blades, a narrow pale dorsal stripe emerging through the dark mane and small tapered tufts at the hem. Keep the rust braid continuous as in the new sculpt; parts exposed in the new back view are woven fabric. The original upper-body garment, ivory horn, pale fur around the muzzle, dark anatomical nostrils, expression, original soft top light and handmade brushed character are retained. The background around the four subjects remains perfectly flat uniform RGB 154,154,154. No text or border.
```

In jeder Ansicht wurden die Außenkanten der neuen Schulterbemalung zeilenweise an die Skulptur angepasst. Die Mähne und die darunter freigelegte Schärpe stammen aus dieser Übermalung. An der Brust geht sie weich in das ursprüngliche Gemälde über. Materialmasken aus Blender begrenzen die kühlere Rindenbraun-Abstimmung auf Fell und Mähne. Nasenspiegel, Hörner, Knochenknebel, Leinen und Rockborte behalten ihre eigenen Materialfarben. An den neuen Konturen von Bart, Hufen und Gürtel reicht die jeweils benachbarte Malfarbe bis zur geglätteten Renderkante.

Der Vergleich der finalen RGB-Pixel mit dem Alpha-Kanal der vier neuen Vorlagen ergab folgende Silhouetten-IoU.

| Vorn | Links | Hinten | Rechts |
| ---: | ---: | ---: | ---: |
| 99,9966 % | 99,9914 % | 99,9951 % | 99,9922 % |

## Prototypvorlagen

Für jede Ansicht diente das gleichnamige RGBA-Rendering aus `.blender/auerochse/vorlagen/` als erstes Bild. Ich habe dessen Originalgröße beibehalten und es vor dem ImageGen-Aufruf auf vollflächiges `#9a9a9a` gesetzt. Für alle vier Aufrufe folgten in derselben Reihenfolge die drei Stilreferenzen aus `tools/blender/textures/auerochse/konzept-0/`:

1. `turnaround.png` für Figur, Kleidung und Malstil
2. `kopf.png` für Gesicht, Mähne und Hörner
3. `farbtafel.png` für Materialfarben und Oberflächen

## Ausrichtung und Prüfung des Prototyps

Ich habe die Figur in den ImageGen-Ergebnissen anhand von Farbigkeit und Helligkeit gegenüber dem grauen Hintergrund segmentiert. Danach habe ich die Konturen anhand benachbarter Kantenpunkte und deren Normalen lokal registriert. Der Versatz nimmt zur Bildmitte der Figur hin mit dem Abstand zur Kontur ab. Im rechten Profil habe ich zusätzlich das gemalte Auge lokal um ungefähr sieben Pixel nach links auf das Blender-Auge ausgerichtet. Über kleine Lücken am Rand habe ich Farbe von innen fortgesetzt. Der RGB-Export verwendet den Original-Alpha-Kanal des Renderings einschließlich seiner Kantenglättung auf `#9a9a9a`.

| Ansicht | IoU vor Ausrichtung | IoU nach Ausrichtung vor Maske | Kantenabstand vor → nach (95. Perzentil) | IoU der finalen RGB-Pixel |
| --- | ---: | ---: | ---: | ---: |
| `vorne.png` | 98,27 % | 99,54 % | 4,24 → 1,00 px | 99,999835 % |
| `links.png` | 95,60 % | 98,73 % | 10,30 → 3,16 px | 100,000000 % |
| `hinten.png` | 98,75 % | 99,62 % | 3,16 → 1,00 px | 99,999835 % |
| `rechts.png` | 95,51 % | 98,43 % | 13,04 → 5,00 px | 99,999734 % |

Die ersten beiden IoU-Spalten vergleichen die segmentierte Bemalung mit der Blender-Silhouette bei Alpha ≥ 128. Die letzte Spalte vergleicht die vom Hintergrund abweichenden RGB-Pixel mit allen Pixeln der Referenz bei Alpha > 0. Außerhalb der Renderkontur sind sämtliche Pixel exakt `#9a9a9a`. Einzelne fast transparente Randpixel runden im 8-Bit-Export auf den Hintergrundwert. Die Konturmetriken messen ausschließlich die Silhouette.

- **Vorn** sind Maulring, zwei Nasenlöcher und drei Knebel gut lesbar, bei kleinen Korrekturen am Stirnschopf und an den Fellkanten.
- **Links** bleiben der rote Schultergurt und der seitliche Knochenknebel sichtbar, während die Mähnen- und Fesselränder lokal enger an das Modell gezogen wurden.
- **Hinten** sitzt der cremefarbene Aalstrich mittig und folgt der Mähne bis zur Schärpe.
- **Rechts** benötigten Mähne und Fesselfell die stärkste Konturkorrektur, und die Hornspitze bleibt etwas heller als in den anderen Ansichten.

## ImageGen-Prompts im Wortlaut

Jeder Aufruf an das integrierte ImageGen-Werkzeug enthielt den gemeinsamen Block, gefolgt von einer Leerzeile und dem jeweiligen Ansichtsblock.

### Gemeinsamer Block

```text
Use case: style-transfer, precise surface paintover for a production UV texture projection.
Image 1 is the exact full-canvas geometry and paint target. Images 2–4 are the original character turnaround, head look and material palette, respectively. Use those three solely for brushwork, surface details and colours. Paint directly onto image 1. This is the identical stylized low-poly 3D model, in the identical orthographic camera, shown on the identical flat #9a9a9a RGB background. Preserve every silhouette edge, the intersections of every part, exact clothing geometry, all gaps, horn curves, tail, existing centered framing, vertical coordinate and baseline. Use full unchanged portrait canvas 1024×1536. Do not redraw the model in the leaner proportions and A-pose of the art. Do not shift, zoom, rotate, extend or recompose even a little. Keep the model's hands, rounded shoulders, short arms, skirt, hocks and facial features at their original pixel positions. No extra tufts that change an edge. Maintain detached projected pieces wherever present.
Hand-paint the existing surfaces with smooth, readable planes and subtle distinct brush strokes. Short warm chestnut fur follows chest, abdomen, shoulders, arms and visible leg muscles. Paint lighter muscular planes, soft dark grooves and a lighter ventral line where visible. Dark red-brown mane, forelock, beard, nape and hump use chunky layered locks with lighter tips. Paint a cream muzzle ring around the dark brown-black nose pad, two nostrils as visible, dark eyes with a tiny warm catchlight and heavy brow, muted pinkish-brown inner ears as visible. Paint ivory horns with soft growth rings and brown shading toward the tips, no metal. Lower legs have shaggy chestnut fetlock fur darkening toward the dark brown-black cloven hooves. Fur on hand backs, slightly lighter bare palms, dark blunt nails where visible. Chestnut tail with deep brown tuft. Felted moss-green wool skirt with an ochre woven step-pattern band following the exact existing wavy hem. Brown leather belt with stitched edges and carved bone toggles wherever present in the edit target. Existing rust-red sash uses subtle woven braiding. Undyed linen bands with narrow brown leather ties crossing over them, contained entirely on the existing forearm wraps.
Soft diffuse top light along the vertical axis, with gentle light/dark form planes and mild occlusion in creases. Neutral warm earth tones at medium exposure, subdued highlights, no side or rim light, no cast shadow. Same exposure and material colours as the other three angles. Use a perfectly uniform flat neutral mid-grey RGB(154,154,154) background outside the exact model shape, including in its gaps. No text, no labels, no logos. Deliver the single painted model view.
```

### Vorne

```text
Front orthographic view. Keep each feature centered on its existing model position, two dark nostrils on the nose pad, the three horizontal bone toggles at their aligned positions, and two individually visible toes on each hoof. The rust sash rises toward image right. Short abdominal pigment strokes follow the portions exposed by this sash.
```

### Links

```text
Character’s left side, a true profile with nose and hoof pointing to image left and tail on image right. Paint the exact single visible arm and hand, pointy horn, existing dark mane folds, rear red strap and the single small projected bone toggle in front of the belt. The skirt's ochre band hugs the exact original undulating hem.
```

### Hinten

```text
Back orthographic view. Add a narrow pale cream stripe centered on the visible spine, following the painted mane locks and continuing over the exposed back, interrupted by existing clothing. Keep the centered tail where it overlaps the skirt and the red sash in its existing visible position from image left shoulder toward image right belt.
```

### Rechts

```text
Character’s right side, a true profile with nose and hoof pointing to image right and tail on image left. Paint the exact single visible arm and hand, pointy horn, existing dark mane folds, red straps and the single small projected bone toggle in front of the belt. The skirt's ochre band hugs the exact original undulating hem.
```

