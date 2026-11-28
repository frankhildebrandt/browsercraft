# Übermalung der Funkling-Frau

![Vier Projektionsansichten](vorschau.png)

OpenAI ImageGen übermalte eine Tafel aus den vier eigenen Blender-Farbvorlagen. Jede Vorlage wurde auf halbe Größe gebracht, auf ihre sichtbare Kontur beschnitten und in einer 384 Pixel breiten Spalte vor Grau zentriert. Das [eigene Konzeptblatt](../konzept-1/turnaround.png) lieferte die zweite Referenz für Gesicht, Paletten und Materialien.

Für die vier RGB-Dateien wurde die Tafel wieder in die Originalkameras (1024 × 1536) eingepasst. Scheitel, Augen, Kragen, Gürtel, Schürze, Stiefel und Sohle dienten als Höhenmarken. An den Konturen wurde Farbe aus derselben Zeile fortgesetzt und mit dem Alpha der Originalvorlage auf Grau (#9a9a9a) komponiert. Der Schürzensaum liegt im Gemälde etwas tiefer als im Modell. Die folgende Messung prüft die äußere Kontur.

| Ansicht | Silhouetten-IoU |
| --- | ---: |
| Vorn | 99,9687 % |
| Links | 99,9749 % |
| Hinten | 99,9598 % |
| Rechts | 99,9781 % |

## Prompt

Paint directly over the first image of four 3D models. Keep exact view positions, orthographic front, left profile, back, right profile, exact bounding boxes, pose and placement of every feature. It is a UV projection source. Use the second image only for painted material details, skin, face and clothing colors. Show the same adult female copperworker four times. Work entirely inside the models. Bring out open hazel eyes, smiling lips, freckled peach cheeks, soft swept honey hair with a low braided bun, russet leather apron with small embroidered spark motifs and weathered edges, a muted petrol vest with copper buttons and pockets, rolled linen sleeves, ochre wool pants and brown lace boots. Warm and readable brush-painted diffuse surfaces illuminated softly from directly above, medium exposure. Entire background is a flat uniform RGB(154,154,154), no text, no cast shadows, no added objects. Keep simplified mesh proportions and the silhouette exactly as in the first image.
