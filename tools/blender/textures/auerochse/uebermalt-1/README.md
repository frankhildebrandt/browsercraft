# Auerochsen-Frau · Übermalung der Feldvermesserin

Die vier Einzelansichten entstanden mit OpenAI ImageGen. Jeder Aufruf erhielt die entsprechende orthografische Blender-Farbvorlage sowie die eigene Ganzkörper- und Kopftafel. Für die Malvorlage wurden die RGB-Kanäle des Renderings mit einer Potenz von 0,72 aufgehellt und mit dessen Alpha-Kanal auf Grau (154, 154, 154) gesetzt. Augenhöhlen, Finger und Kleidungskanten blieben dadurch im dunklen Fell lesbar. [Konzept und Farbproben](../konzept-1/README.md)

![Vier ausgerichtete Projektionsgemälde von vorn, links, hinten und rechts](vorschau.png)

## Ausrichtung und Kontrolle

Für jede Ansicht wurden der einfarbige Hintergrund und die Figur getrennt. Zuerst wurden Höhe und Breite der bemalten Figur auf die Blender-Kontur ausgerichtet. Die signierten Abstandsfelder der Umrisse dienten zur lokalen Korrektur der Kanten. Am Unterkiefer der Profile folgt die Bemalung zusätzlich zeilenweise der jeweiligen Modellkante. Die letzte Fassung der Skulptur hat den Schwanzansatz unter dem Westensaum. Dafür wurde die Bemalung der Schwanzwurzel in der Rückansicht und den Profilen an ihre gerenderte Materialmaske angepasst. Der freigelegte Teil der Weste übernimmt die Wollzeichnung desselben Kleidungsstücks.

Die angemalten Randfarben reichen bis in die geglätteten Kanten der endgültigen Vorlagen. Der Projektionsprüfer vergleicht alle RGB-Pixel, die sich vom grauen Hintergrund unterscheiden, mit der entsprechenden Alphamaske. Jede Einzelansicht misst 1024 × 1536 Pixel. Der Prüflauf verwendete Blender 5.2.4 LTS und `npm run blender -- tools/blender/figur.py check auerochse_1`.

| Ansicht | Silhouetten-IoU |
| --- | ---: |
| [Vorn](vorne.png) | 99,9976 % |
| [Links](links.png) | 99,9983 % |
| [Hinten](hinten.png) | 99,9998 % |
| [Rechts](rechts.png) | 100,0000 % |

## Bildaufträge

Jeder Auftrag bestand aus dem gemeinsamen Text, einer Leerzeile und dem jeweiligen Ansichtstext.


### Gemeinsamer Text

```text
Production paintover for projecting one original character texture back onto the identical 3D figure. Image 1 is the exact orthographic paint target: paint over its existing surface colour regions with the camera, objects, proportions, rests, framing and silhouettes pixel-locked. Images 2 and 3 are our own full-body turnaround and head/material sheet; use them for the materials, palette, facial expression and brushwork, while the actual geometry and even the fingers, sleeves, mane tufts and negative spaces come from Image 1. Return just Image 1 in its original portrait framing, 1024 by 1536. The subject is a mature female bovine field surveyor with ivory lyre horns, practical wool clothing and a quiet, attentive face.

Give the visible surfaces legible soft brush planes and fine directional detail: muted cool bark-brown fur with grey-tan midtones, a compact dark umber mane and swept forelock, soft buff fur around the dark natural muzzle, a small warm reflection in each visible brown eye. Paint the slender ivory horns with gentle growth striations and softly browned tips. Close-fitting sleeveless lichen-ochre wool vest with a diagonal overlap, a plum yoke across the shoulders, an indigo felt wrap skirt with ochre woven right-angled step trim following the existing hem. Keep the narrow brown belt, pale flat bone fastening wherever visible, off-white linen wrist wraps, five-finger hands, dark cloven hooves and the single tail with its umber tuft in their exact rendered locations. Keep the vest closed and the strong shoulders anatomical. Use the medium exposure of the painted references and the eye, nose and garment positions of the sculpt. Paint only the surfaces visible from this angle. Preserve clean, easily readable shapes and distinguish matte fur, felt, leather and bone under the same soft diffuse overhead light. No cast shadows, ground, directional shine or rim lights. Uniform neutral midgrey RGB 154,154,154 through every outside area and gap; no text, swatches, outlines or panels. The material brush strokes stay inside each original colour region. Do not copy the looser stance, framing, proportions or camera of the concept.
```

### Vorn

```text
Straight front view, exactly as Image 1. Keep head and apparent eye spacing aligned to the sculpt, with two distinct nostrils, dark pupils and a buff muzzle surround. Follow the sculpted diagonal vest closure and the palette of the concept. Retain all image-left and image-right asymmetries of this front-facing target, including the actual direction of the swept forelock, wrap and wool yoke.
```

### Links

```text
Exact side view with the nose and hooves pointing to IMAGE LEFT. Preserve the one visible eye, profile of the nasal bridge, shoulder, bent horn tip, foreground arm and the tip of the tail on image right. Follow the precise side-opening of the skirt wherever it is visible; retain matching indigo, ochre border, plum yoke and lichen vest.
```

### Hinten

```text
Back orthographic view. Show the back of the ears, mane, vest and skirt as flat readable forms. The small layered dark mane falls over the plum yoke on the upper back; the single tail runs along the existing central path over the indigo skirt and ends in its own dark tuft. Leave the back of the head and the rear belt uninterrupted wherever the target has no features.
```

### Rechts

```text
Exact side view with the nose and hooves pointing to IMAGE RIGHT. Preserve the one visible eye, the profile of the nasal bridge, shoulder, bent horn tip, foreground arm and the tip of the tail on image left. Preserve the actual skirt overlap on this side and the same composition and paint colours as the other angles.
```
