# Funktionale Grundlage und Asset-Herkunft

Die funktionale Grundlage war die Würfelwild-Spezifikation in der Aufgabenstellung. Weltregeln, Generator, Voxel-Daten, Meshing, DDA, Physik, Inventar, Rezepte und Speicherformat wurden dafür im Repository implementiert. Als Referenz dienten die Schnittstellen der Browserplattform und der allgemeinen Renderbibliothek. Quellen für diese Schnittstellen sind die [Three.js-Referenz zum WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [MDN zu Pointer Lock](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) und [MDN zum Abschluss von IndexedDB-Transaktionen](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event).

Der Texturatlas enthält lokal erzeugte Materialflächen mit je 128 × 128 Pixeln. Gras, Blätter, Ackerfurchen, Gesteinsrisse und Holzfasern entstehen aus eigenen prozeduralen Mustern. Die 33 hinzukommenden Biommuster werden mit eigenen Farbpaletten, periodischem Rauschen und geometrischen Mustern erzeugt. Canvas setzt daraus die Farb-, Normalen-, Rauheits- und Emissionskarten sowie die Blocksymbole zusammen. Windbewegte Grashalme, Himmel, Wasser, Feuer und die Reflexionsprojektion verwenden eigene Shader. Web Audio erzeugt die kurzen Töne für Abbau, Platzierung, Zünden und Menüs aus Rauschen und Oszillatoren. Die Oberfläche, das Würfelsymbol und die Startszene sind für Würfelwild gestaltet. Die Startszene nutzt den normalen Generator und Renderer.

Die sammelbaren Nahrungspflanzen verwenden eigene prozedurale Pixelmuster und Farben. Aus denselben Mustern entstehen ihre Inventarsymbole. [Pflanzenmuster](src/render/materials/forage-surfaces.ts)

Die Flächen des Schmelzofens sind prozedural erzeugt. Inventarsymbole für Barren und Metallwerkzeuge entstehen aus eigenen Canvas-Formen. In der Ich-Perspektive verwenden die Metallwerkzeuge die vorhandenen Werkzeugmodelle mit angepassten Materialien für die Metallköpfe. [Ofentextur](src/render/materials/furnace.ts) · [Metallsymbole](src/render/metal-icons.ts) · [Werkzeugmaterialien](src/render/held-tool.ts)

Kisten, Türen und Dekoblöcke verwenden eigene prozedurale Atlasflächen für Holzmaserung, Beschläge, Mauerfugen, Fliesen und Reliefs. Teppichmuster, Flechtwerk, Gitteröffnungen und leuchtende Laternenflächen entstehen aus denselben Verfahren. Canvas erzeugt die zugehörigen Inventarsymbole im Browser. [Kisten und Türen](src/render/materials/construction.ts) · [Dekorationsmuster](src/render/materials/decorations.ts) · [Inventarsymbole](src/render/textures.ts)

Die 224 Inselentwürfe entstehen aus eigenen Voxel-Bauplänen. Korallen, Perlmuscheln, Waldporlinge und Bakenfeuer verwenden lokal definierte Teilformen und prozedurale Materialflächen. Ihre Symbole projizieren dieselben Teilformen in Canvas. [Inselentwürfe](src/world/prefabs/island/catalog.ts) · [Neue Materialflächen](src/render/materials/expedition-finishes.ts) · [Dekosymbole](src/render/decoration-icon.ts)

Leuchtpflanzen und versunkene Ruinen verwenden eigene Voxel-Formen. Die Emissionskarten der Pflanzen erzeugt Canvas aus prozeduralen Mustern und pflanzenspezifischen Farben. [Flora-Materialien](src/render/materials/flora-finishes.ts) · [Unterwasserbauten](src/world/prefabs/island/submerged-shapes.ts)

Fensterrahmen, Zaunriegel und Treppen entstehen aus eigenen Quaderformen und nutzen die vorhandenen Materialflächen. Die transparente Fensterfläche erhält einen lokal gezeichneten Farbverlauf mit dezenten Lichtstreifen. [Glasfläche](src/render/window-glass.ts) · [Blockformen](src/blocks/definitions/architecture)

Dachschrägen und Halbblöcke verwenden lokal definierte Keil- und Quaderformen mit vorhandenen prozeduralen Materialflächen. Ihre Inventarsymbole entstehen aus Canvas-Polygonen. [Dachgeometrie](src/blocks/definitions/architecture/roof/oak-roof.ts) · [Inventarsymbole](src/render/architecture-icons.ts)

Die Startansicht, Dialograhmen, Tasten und Kartenmarker im Pixelstil sind mit CSS gestaltet. Überschriften verwenden die lokal mitgelieferte Schrift Pixelify Sans unter der SIL Open Font License 1.1. [Schriftquelle](https://github.com/google/fonts/tree/92345ac0dbb28d27dbd32f3a782e84c55eaac214/ofl/pixelifysans) · [Lizenztext](public/licenses/PixelifySans-OFL.txt)

Die Pixelinsel auf dem Ladescreen wurde für Würfelwild aus selbst gezeichneten Farbflächen und Wasserpixeln erzeugt. [Ladeillustration](src/ui/boot-island.png)

Leiterschienen, Sprossen und Zauntorflügel entstehen aus prozeduralen Quadern. Die eigenen Inventarsymbole werden in Canvas gezeichnet. [Leiterform](src/blocks/definitions/architecture/ladder/oak-ladder.ts) · [Torform](src/blocks/definitions/architecture/gate/oak-gate.ts) · [Symbole](src/render/architecture-icons.ts)

Wolken, Nebel, Blitze, Sternenfelder, Polarlicht, Regen und Schnee verwenden prozedurale Farb- und Geometriemuster. Regenrauschen, Wind und Donner entstehen aus lokal erzeugtem Rauschen mit Web-Audio-Filtern und Hüllkurven. [Himmel](src/render/environment.ts) · [Partikel](src/render/precipitation.ts) · [Ton](src/game/weather-audio.ts)

Erzadern, Edelsteinflächen und die Rinde und Schnittflächen der Holzarten entstehen aus eigenen prozeduralen Mustern. Die Lavaglutfarbe verwendet eine lokal erzeugte Textur und wird im Geländeshader animiert. Die Inventarsymbole der Edelsteine sind im Browser gezeichnet. [Geologietexturen](src/render/materials/geology-surfaces.ts) · [Lavaglut](src/render/lava.ts) · [Inventarsymbole](src/render/textures.ts)

Spitzhacken, Schaufel, Gartenhacke, Holzfälleraxt und Feueranzünder bestehen aus selbst entworfenen, in Blender extrudierten Profilen mit eigenen Materialien. Das [Erzeugungsskript](tools/blender/tools.py) schreibt die GLB-Modelle und rendert die transparenten Inventarsymbole lokal mit Cycles. Die Steine und Holzscheite der Feuerstelle werden aus eigener Geometrie zusammengesetzt.

Das [Ruderboot](src/render/boat.ts) besteht aus lokal erzeugten Quadern mit animierten Rudern und einer Spur aus Schaumstreifen. Der Steg verwendet den vorhandenen, prozedural erzeugten Bretterbelag.

Runa, Taro und Mira sind kantige Figuren aus Quadern mit eigenen Pixelmustern für Gesicht, Kleidung und Zubehör. Die GLB-Dateien speichern die Pixel als Farbfelder im Mesh. [Das Blender-Skript](tools/blender/characters.py) erzeugt die Gelenkhierarchie, acht Keyframe-Clips einschließlich der sitzenden Ruderbewegung und die Porträts. Der Multiplayer-Server verwendet das MIT-lizenzierte Paket `ws` für WebSockets. Das Spielprotokoll und die Raumlogik wurden für Würfelwild entwickelt. [Lizenzhinweise](public/THIRD-PARTY-LICENSES.txt)

Three.js rendert die Szene über WebGL2. Vite erzeugt den statischen Build. TypeScript, Vitest und fake-indexeddb gehören zur Entwicklungs- und Testumgebung. Die genauen Versionen stehen im Lockfile. Der Produktionsbuild enthält die [Lizenzhinweise zu Three.js und dem Vite-Polyfill](public/THIRD-PARTY-LICENSES.txt). [Three.js](https://threejs.org/docs/pages/WebGLRenderer) · [Vite](https://vite.dev/guide/) · [Vitest](https://vitest.dev/) · [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)

Die Entwicklungsabhängigkeiten Vite, Vitest und die Three.js-Typdefinitionen verwenden MIT. TypeScript und fake-indexeddb verwenden Apache-2.0. Die Lizenztexte sind in den jeweiligen npm-Paketen enthalten.

Der optionale serverseitige S3-Speicher verwendet das unter Apache-2.0 lizenzierte AWS SDK für JavaScript. Der SDK-Client stellt den allgemeinen Objektzugriff bereit, Würfelwild definiert das Format, die Wiederherstellung und die lokale Warteschlange. [AWS SDK für JavaScript](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/)
