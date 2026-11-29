# Übermalung der Funkling-Frau

![Vier Projektionsansichten](vorschau.png)

OpenAI ImageGen übermalte eine Tafel aus den vier eigenen Blender-Farbvorlagen. Jede Vorlage wurde auf halbe Größe gebracht, auf ihre sichtbare Kontur beschnitten und in einer 384 Pixel breiten Spalte vor Grau zentriert. Das [eigene Konzeptblatt](../konzept-1/turnaround.png) lieferte die zweite Referenz für Gesicht, Paletten und Materialien.

Für die vier RGB-Dateien wurde die Tafel wieder in die Originalkameras (1024 × 1536) eingepasst. Scheitel, Augen, Kragen, Gürtel, Schürze, Stiefel und Sohle dienten als Höhenmarken. An den Konturen wurde Farbe aus derselben Zeile fortgesetzt und mit dem Alpha der Originalvorlage auf Grau (#9a9a9a) komponiert. Der Schürzensaum liegt im Gemälde etwas tiefer als im Modell. Die folgende Messung prüft die äußere Kontur.

| Ansicht | Silhouetten-IoU |
| --- | ---: |
| Vorn | 99,9740 % |
| Links | 99,9374 % |
| Hinten | 99,9556 % |
| Rechts | 99,9125 % |

## Prompt

Paint directly over the first image of four 3D models. Keep exact view positions, orthographic front, left profile, back, right profile, exact bounding boxes, pose and placement of every feature. It is a UV projection source. Use the second image only for painted material details, skin, face and clothing colors. Show the same adult female copperworker four times. Work entirely inside the models. Bring out open hazel eyes, smiling lips, freckled peach cheeks, soft swept honey hair with a low braided bun, russet leather apron with small embroidered spark motifs and weathered edges, a muted petrol vest with copper buttons and pockets, rolled linen sleeves, ochre wool pants and brown lace boots. Warm and readable brush-painted diffuse surfaces illuminated softly from directly above, medium exposure. Entire background is a flat uniform RGB(154,154,154), no text, no cast shadows, no added objects. Keep simplified mesh proportions and the silhouette exactly as in the first image.

## Gesichtsstudie

Für die vertieften Augenhöhlen und die neu modellierten Gesichtsebenen hat OpenAI ImageGen ausschließlich die vier projekteigenen Blender-Kopfansichten und das Konzeptblatt als Referenz erhalten. Als Bearbeitungsziel diente je Ansicht der Vorlagenausschnitt von (256, 158) bis (768, 500), als Tafel in der Reihenfolge vorn, links, hinten, rechts. Die Malerei wurde anhand der Scheitel-, Augen-, Nasen-, Lippen- und Kinnhöhen sowie der Konturen wieder in die einzelnen Vorlagen eingepasst. Nach dem Kürzen der Nase wurden die Profilkonturen erneut eingepasst. Der Übergang zur bisherigen Bemalung liegt am Hals. Rund um die Augen erhält die Frontansicht Vorrang, damit die seitliche Augenmalerei an den Flanken des Nasenrückens nicht ein zweites Mal erscheint.

### Auftrag für die Gesichtsübermalung

Paint directly onto image 1, four exact orthographic views of one original adult copperworker's head. This sheet is a calibrated projection target: match all four silhouettes and facial landmarks exactly. Retain camera crop, nose-tip projection, recessed eyes, cheek ridges, mouth height, chin, ears and hairline. Top left frontal, top right facing left in profile, bottom left back, bottom right facing right in profile. Image 2 supplies only design, hair color, and hand-painted brush technique. Paint a warm peach, lightly freckled adult face with clear hazel irises, natural eye whites, single eyebrows, eyelid folds following the existing eye shapes, nostrils tucked under the projected nose tip, soft cheek planes and a confident subtle smile. Low braided honey-blond bun, broad swept forelock, fine copperworker's complexion. Keep equal medium exposure in all views with diffuse overhead soft light, warm highlights and cool soft shadows, retaining clear sculpted dimensionality; avoid strong directional lighting. Exact uniform background RGB(154,154,154). No lettering or embellishment. Exact four views, no additional views.
