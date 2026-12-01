# Blender für Browsercraft

Der Workflow verwendet [Blender 5.2 LTS](https://www.blender.org/download/LTS/). Der npm-Befehl findet Blender unter macOS in `~/Applications` oder `/Applications` und sucht zusätzlich im `PATH`. Setze `BLENDER_BIN` auf die ausführbare Datei, wenn Blender an einem anderen Ort installiert ist.

```sh
npm run blender -- --version
npm run blender -- tools/blender/smoke.py
```

Der zweite Befehl erstellt eine kleine Küstenmarke und prüft den GLB-Export durch Rückimport in Blender. Die Dateien landen unter `.blender/smoke/`.

| Datei | Zweck |
| --- | --- |
| `kuestenmarke.blend` | Editierbare Szene mit Kamera, Beleuchtung und gepackter Holztextur |
| `kuestenmarke.glb` | Modell mit eingebetteten Materialien und Holztextur für Three.js |
| `holz.png` | Separat verwendbare, prozedural erzeugte 128 × 128 Textur |
| `kuestenmarke-vorschau.png` | Mit Cycles gerendertes Vorschaubild |

Eigene Python-Skripte startest du mit `npm run blender -- pfad/zum/skript.py`. Argumente hinter dem Skriptpfad werden nach `--` übergeben. Die Skripte laufen ohne Oberfläche mit Werkseinstellungen und einem projektspezifischen Blender-Benutzerverzeichnis unter `.blender/user/`. Die generierten Dateien sind lokal. Für die Verwendung im Spiel übernimm fertige Assets gezielt und vermerke ihre Herkunft in der [Asset-Herkunft](../../docs/CLEAN_ROOM.md).

In der macOS-Agent-Sandbox schlug der Start von Metal fehl. Der Exporttest lief in einer lokalen Sitzung mit Metal-Zugriff erfolgreich.

Mit `npm run blender -- tools/blender/tools.py` erzeugst du die sechs Werkzeugmodelle und Symbole unter `public/tools/` erneut. Blender speichert die editierbaren Szenen zusätzlich unter `.blender/tools/`. Das Spiel lädt die GLB-Dateien bei Auswahl und verwendet die PNG-Dateien für Katalog, Rezepte und Werkzeugleiste.

`npm run blender -- tools/blender/characters.py` erzeugt Runa, Taro und Mira als GLB mit acht benannten Animationsclips und je einem 224 × 224 Pixel großen PNG-Porträt unter `public/characters/`. Die editierbaren Szenen liegen unter `.blender/characters/`. Die Quellen für Kopf, Kleidung und Bewegungsabläufe stehen in [explorer_heads.py](explorer_heads.py), [explorer_clothes.py](explorer_clothes.py) und [explorer_motion.py](explorer_motion.py).

`npm run blender -- tools/blender/wardrobe.py` modelliert Tunika, Hose und Schuppensegel für die konfigurierbaren Figuren. Blender speichert Szene und Render unter `.blender/wardrobe/` und exportiert triangulierte Flächen nach [wardrobe-mesh-data.ts](../../src/render/characters/wardrobe-mesh-data.ts). Der Renderer passt diese Flächen an die Gelenke, Körpermaße und gewählten Farben an. Änderungen an den Formen erfolgen in [wardrobe_meshes.py](wardrobe_meshes.py).

`npm run blender -- tools/blender/portrait.py --render` exportiert [Gesichtsformen, Nasen, Lippen, Schnauze, Ohren und Halsansatz](face_meshes.py) sowie [Haarkappen und Luchsohr](portrait_meshes.py) nach [portrait-mesh-data.ts](../../src/render/characters/portrait-mesh-data.ts). Die drei Wegmenschenformen teilen sich die Blender-Quellen für Kiefer, Wange, Hinterkopf und Halsansatz mit den klassischen Entdeckern. Die editierbare Mehransichten-Studie, ihr Render und der geprüfte GLB-Export liegen unter `.blender/portrait/`. `tools/blender/characters.py` exportiert die klassischen Entdecker mit ihren beiden Lidformzielen.

`npm run blender -- tools/blender/folk.py --render` exportiert [Lichthain-Elfen und Auerochsenvolk](folk_meshes.py), [Karruk und Moorhauer](tusk_meshes.py), [Basaltzwerge, Funklinge und Bartformen](compact_meshes.py), [Korallenleute und Glutschuppen](coastal_meshes.py), [Stollenwichtel und Dämmerluchse](beast_meshes.py), [Pilzhütler und Felsgeborene](spore_stone_meshes.py) sowie [Sterngeweihte und Dorngänger](hornfolk_meshes.py) nach [folk-mesh-data.ts](../../src/render/characters/folk-mesh-data.ts). Unter `.blender/folk/` liegen die editierbare Studie, ihr Render und der in Blender geprüfte GLB mit beiden Lidformzielen. Mit `--elf-study`, `--ox-study`, `--tusk-study`, `--compact-study`, `--coastal-study`, `--beast-study`, `--spore-stone-study` oder `--horn-study` zeigt die Studie die jeweilige Kopfgruppe in Dreiviertel und Profil.

`npm run blender -- tools/blender/footwear.py` erzeugt den seitlich geschnürten Wanderstiefel. Die Vorlage in [footwear_meshes.py](footwear_meshes.py) definiert Schaft und Fußteil für getrennte Gelenke. Der Export schreibt [trail-boot-mesh-data.ts](../../src/render/characters/trail-boot-mesh-data.ts) und legt die Blender-Szene und das Vorschaubild unter `.blender/footwear/` ab.

`npm run blender -- tools/blender/chest.py` erzeugt Wickelüberwurf und Schuppenpanzer aus [chest_meshes.py](chest_meshes.py). Der Export schreibt [chest-mesh-data.ts](../../src/render/characters/chest-mesh-data.ts). Szene und Vorschau liegen unter `.blender/chest/`.

`npm run blender -- tools/blender/hands.py` erzeugt die Hände in Ruhe- und Griffpose, den Kletterhandschuh und die Schuppenstulpe aus [hand_meshes.py](hand_meshes.py). Der Export schreibt [hand-mesh-data.ts](../../src/render/characters/hand-mesh-data.ts). Die editierbare Modellstudie und ihr Render liegen unter `.blender/hands/`. Die Startfiguren verwenden dieselben Grundformen über `characters.py`.

`npm run blender -- tools/blender/headwear.py` erzeugt die Wetterkapuze mit Halswickel sowie Visierhelm und hochgeklapptes Visier. Der Export schreibt `src/render/characters/headwear-mesh-data.ts`. Die editierbare Szene und die gerenderte Studie liegen unter `.blender/headwear/`. [Blender-Entwürfe](headwear_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/headwear-mesh-data.ts)

`npm run blender -- tools/blender/legs.py` erzeugt die Stoffhosenformen, den gespaltenen Huf, das Wanderpolster und das Schuppenbeinschild. Die getrennten Geometrien für Oberschenkel, Kniekappe und Unterschenkel liegen in `src/render/characters/leg-mesh-data.ts`. Die editierbare Szene und die gerenderte Beugestudie liegen unter `.blender/legs/`. [Blender-Entwürfe](leg_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/leg-mesh-data.ts)

`npm run blender -- tools/blender/backwear.py` erzeugt den Kurzmantel mit Schließe und den Flechtrucksack mit Deckel und Schulterriemen. Der Export schreibt `src/render/characters/back-mesh-data.ts`. Die editierbare Szene und die gerenderte Studie liegen unter `.blender/backwear/`. [Blender-Entwürfe](back_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/back-mesh-data.ts)

`npm run blender -- tools/blender/waistwear.py` erzeugt die Taschenschärpe mit Ledertasche und die beiden Schürzenschnitte. Der Export schreibt `src/render/characters/waist-mesh-data.ts`. Die separate Lederhülle, die Schnallen sowie die gefalteten Stoffteile bleiben in der editierbaren Szene unter `.blender/waistwear/` erhalten. [Blender-Entwürfe](waist_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/waist-mesh-data.ts)

`npm run blender -- tools/blender/hair.py` erzeugt Stachelkamm, Doppelflechten, Drehknoten und die eingerollte Pilzkrone. Der Export schreibt `src/render/characters/hair-mesh-data.ts`. Die editierbare Szene und die gerenderte Studie liegen unter `.blender/hair/`. [Blender-Entwürfe](hair_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/hair-mesh-data.ts)

`npm run blender -- tools/blender/sleeves.py` exportiert den durchgehenden Stoffärmel, den sichtbaren Unterärmel der Werkzeugansicht und die offene Schnallenstulpe nach `src/render/characters/sleeve-mesh-data.ts`. Die editierbare Gelenkstudie und der beim Export geprüfte GLB-Rückimport liegen unter `.blender/sleeves/`. [Blender-Entwürfe](sleeve_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/sleeve-mesh-data.ts)

`npm run blender -- tools/blender/eyes.py` exportiert die gewölbten Augenflächen und Lider in drei Stellungen nach `src/render/characters/eye-mesh-data.ts`. Die editierbare Lidstudie, ihr Render und der GLB mit beim Rückimport geprüften Formzielen liegen unter `.blender/eyes/`. `folk.py --render --beast-study` prüft die Fennek- und Luchsaugen zusammen mit Kiefer, Wangenfell und Hals in den vier montierten Ansichten. [Blender-Entwürfe](eye_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/eye-mesh-data.ts)

`npm run blender -- tools/blender/folk.py --render --grave-study` exportiert die Grabwache mit Schädel, Nasenform, Hals und Kurzhaar nach `src/render/characters/folk-mesh-data.ts`. Die montierte Studie zeigt die Figur frontal, bei 45°, im Profil und mit geschlossenem Lid. Der GLB-Rückimport prüft beide Lidformziele in jeder Ansicht. [Blender-Entwürfe](grave_meshes.py) · [Exportierte Spielflächen](../../src/render/characters/folk-mesh-data.ts)

`npm run blender -- tools/blender/folk.py --render --wayfarer-lynx-study` montiert den schmalen Wegmenschen und den Dämmerluchs in 45° und im Profil. Die Spielvorlagen des Wegmenschen werden mit `portrait.py`, die Lider mit `eyes.py` und die klassischen Entdecker mit `characters.py` exportiert. [Kopfformen](face_meshes.py) · [Seitenscheitel und Ohrmuschel](wayfarer_meshes.py) · [Luchs](beast_meshes.py)

`npm run blender -- tools/blender/hero_figures.py` baut die bemalte Wegmensch-Frau aus [Körper](hero_body.py), [Kopf](hero_head.py), [Händen, Kleidung und Haaren](hero_parts.py). Cycles backt Licht, Kanten, die [gemalten Gesichtszüge](hero_paint.py) und Haarsträhnen in `public/characters/wegmensch-1-schatten.png`. Die Farbbereiche für Haut, Haar, Tunika und Hose landen in `wegmensch-1-bereiche.png` ([Backen](hero_bake.py)). Das Skript exportiert die Figur mit [Gelenken](hero_rig.py), die wie die Gelenke des Spiels heißen, als `wegmensch-1.glb`. Mit `--preview` rendert es zusätzlich `.blender/hero/vorschau.png`. Im Spiel erscheinen die Figuren mit `?heldenfiguren` in der Adresse, in der Werkstatt mit `npm run scene -- heldenfiguren`.

`npm run blender -- tools/blender/hero_bust.py` modelliert die Lehm-Büste eines Wegmenschen per Skript: Ausgangsform ist der Wegmensch-Kopf, darauf folgen Pinselstriche für Brauenwulst, Nase, Kiefer, Lider und Falten ([Werkzeuge](sculpt_forms.py)). Brauen, Schnurrbart, Koteletten und Frisur bestehen aus [Haarbüscheln](sculpt_clumps.py) mit Strähnenrillen ([Entwurf](hero_bust_hair.py)). Alter und Grimmigkeit stellt `Character(age, scowl)` ein. Das Skript rendert `.blender/bust/lehm.png`.

`npm run blender -- tools/blender/hero_bust_bake.py` legt ein Spielmesh mit etwa 13.000 Dreiecken über die Büste und backt [Normal Map, Ambient Occlusion, Kavitäten, Farbzonen, Augenfarbe und Hauttönung](sculpt_bake.py) nach `.blender/bust/`. Die Farbvorschau landet in `.blender/bust/farbe.png`.

`npm run blender -- tools/blender/hero_head_export.py` backt den modellierten Wegmensch-Kopf mit Hals, Brauen und Augen sowie alle acht [Frisuren und vier Bärte](hero_hairstyles.py) für das Spiel nach `public/characters/wegmensch-0-kopf.glb` mit Normal-, Schatten- und Bereichskarten. Das Spiel setzt den Kopf an das Kopfgelenk der Heldenfigur und färbt Haut, Haar, Brauen und Iris nach dem Editor.

`npm run blender -- tools/blender/hero_body_study.py` modelliert den heroischen Körper des Wegmensch-Manns als Lehmstudie: [Körpermassen](hero_physique.py) mit breiter Brust, schmalerer Taille, kräftigen Unterarmen und großen Händen, dazu die [Kleidungssilhouetten](hero_garments.py) Tunika mit ausgestellten Ärmeln und Rock, Rollkragen, Gürtel mit Schnalle, Armschienen, Hose und Stiefel mit Stulpe. Der gebackene Kopf sitzt etwas verkleinert darauf. Das Skript rendert `.blender/koerper/lehm.png`.

`npm run blender -- tools/blender/hero_body_export.py` legt ein Spielmesh mit etwa 9.500 Dreiecken über Körper, Kleidung und Hände und backt Normalen, Verdeckung, Kavitäten, Farbzonen, Position und Richtung. Daraus [malt](hero_body_paint.py) es die Textur: [weiches gemaltes Licht mit kühlen Schatten und warmen Lichtern](hero_paint_layer.py), dazu die [gemalten Texturen](textures/gemalt/README.md) für Leinen, Wolle, Leder und Fell, Borten am Rocksaum, an Ärmeln und Kragen, Schnürung, Gürtelriemen mit Schnalle, genietete Armschienen und Fellstulpen. Es schreibt `public/characters/wegmensch-0.glb` mit Gelenken sowie `wegmensch-0-{schatten,bereiche,normal}.png`.

### Auerochsen-Mann

Der Auerochsen-Mann entsteht nach dem [Konzeptblatt](textures/auerochse/konzept-0/README.md) mit der [Figurenwerkstatt](../../docs/figuren/ANLEITUNG.md).

1. `npm run blender -- tools/blender/figur.py study auerochse` modelliert ihn als Lehmstudie. Dazu gehören [Körper, Kopf, Hörner und Hufe](auerochse_body.py), [Fell](auerochse_fur.py) als Pelzschicht mit zottigem Saum sowie [Wickelrock, Gürtel, Schärpe und Armwickel](auerochse_garments.py). Das Skript rendert `.blender/auerochse/lehm.png` und Nahansichten.
2. `npm run blender -- tools/blender/figur.py export auerochse` reduziert die Figur auf ein Spielmesh mit etwa 11.000 Dreiecken. Es backt die Karten nach `.blender/auerochse/karten.npz`, schreibt `public/characters/auerochse-0.glb` mit Gelenken und rendert vier [Farbvorlagen](figure_guides.py) mit ihren Kameras nach `.blender/auerochse/vorlagen/`.
3. Ein Bildmodell malt die Vorlagen [über](textures/auerochse/uebermalt-0/README.md). `npm run blender -- tools/blender/figur.py paint auerochse` projiziert die Gemälde dann über die Kameras zurück auf die Textur: Jedes Texel mischt die Ansichten, die es frontal sehen. Der Malschritt benötigt `cwebp` aus libwebp und schreibt `-schatten.webp`, `-normal.webp` und `-bereiche.png`. In der Werkstatt zeigt `npm run scene -- auerochsen` die Figur.

Mit Blender 5.2.4 LTS auf diesem Mac dauerte `study` 30 s, `export` einschließlich Backen und vier Farbvorlagen 78 s und `paint` 8 s. `npm run blender -- tools/blender/figur.py check auerochse` vergleicht die Kontur jeder Übermalung mit ihrer Vorlage. Die [Figurenbindung](auerochse_binding.py) weist Hörner und Schnauze dem Kopf zu, bindet die Hände am Handgelenk und verteilt das Gewicht des Rocksaums auf beide Oberschenkel. [Lehmstudie und Spielansichten](../../docs/figuren/auerochse-mann.md)

### Auerochsen-Frau

Die Feldvermesserin verwendet die [Figurbeschreibung `auerochse_1`](auerochse_1_spec.py). Eigene Formmodule erzeugen die schmalere Schulterpartie, Hornkurve, Weste und den seitlich geschlitzten Rock. Beide Auerochsen verwenden gemeinsame Hufe, Hände und Regeln für die Gelenkbindung. Der Export setzt ihre Armgelenke jeweils 35 cm und ihre Beingelenke 12,5 cm neben die Körpermitte.

Mit `npm run blender -- tools/blender/figur.py study auerochse_1` entstehen die Lehmstudie und die beiden Nahansichten. Auf diesem Mac dauerte das 44 s. `export auerochse_1` schrieb GLB, Backkarten und vier Farbvorlagen in 80 s. `check auerochse_1` prüft die Silhouetten der Gemälde, `paint auerochse_1` erzeugte die drei Spieltexturen in 8,1 s. Mit `material_guides=True` legt der Vorlagenlauf zusätzlich für jede Kamera ein Materialbild an. Damit verwirft die Projektion beispielsweise Pixel einer Manschette vor der dahinterliegenden Weste. Die Option `unique_uvs=True` trennt überlappende UV-Flächen vor dem Backen und packt die betroffenen Inseln neu. [Werkstatt, Spielbilder und Messwerte](../../docs/figuren/auerochse-frau.md)

### Funkling-Frau

Für die [Kupferschmiedin](../../docs/figuren/funkling-frau.md) verwendet die Werkstatt die Figurbeschreibung `funkling_1`. Der Aufruf `npm run blender -- tools/blender/figur.py study funkling_1` rendert die Lehmstudie und zwei Nahansichten in rund 9 Sekunden. Mit `export funkling_1` entstehen in rund einer Minute das gebundene GLB mit Wechselteilen, die Backdaten und vier Farbvorlagen. Mit `check funkling_1` lassen sich die vier [Übermalungen](textures/funkling/uebermalt-1/README.md) gegen die Alpha-Konturen prüfen.

Mit `paint funkling_1` projiziert Blender die vier Gemälde in rund sieben Sekunden und schreibt Bemalung und Normalen als WebP sowie die Bereichsgewichte als PNG. Die Wechselteile teilen sich die UVs der gemalten Kopfoberfläche. Die [Werkstattszene](../../scenes/funklinge.ts) zeigt Varianten, Bewegungen und den Größenvergleich.

Die [Gesichtsstudie](../../docs/figuren/funkling-frau.md#gesicht) modelliert Augenhöhlen, Wangen, Nase und Lippen direkt auf dem unterteilten Schädel. Bei der Projektion erhält die frontale Bemalung im Augen- und Nasenbereich Vorrang. Die Werkstattansichten `gesicht-vorne`, `gesicht-schraeg` und `gesicht-profil` zeigen das Gesicht auf Augenhöhe.
