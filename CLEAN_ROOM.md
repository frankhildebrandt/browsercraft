# Funktionale Grundlage und Asset-Herkunft

Die funktionale Grundlage war die Würfelwild-Spezifikation in der Aufgabenstellung. Weltregeln, Generator, Voxel-Daten, Meshing, DDA, Physik, Inventar, Rezepte und Speicherformat wurden dafür im Repository implementiert. Als Referenz dienten die Schnittstellen der Browserplattform und der allgemeinen Renderbibliothek. Quellen für diese Schnittstellen sind die [Three.js-Referenz zum WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [MDN zu Pointer Lock](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) und [MDN zum Abschluss von IndexedDB-Transaktionen](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event).

Der Texturatlas enthält lokal erzeugte Materialflächen mit je 128 × 128 Pixeln. Gras, Blätter, Ackerfurchen, Gesteinsrisse und Holzfasern entstehen aus eigenen prozeduralen Mustern. Die 33 hinzukommenden Biommuster werden mit eigenen Farbpaletten, periodischem Rauschen und geometrischen Mustern erzeugt. Canvas setzt daraus die Farb-, Normalen-, Rauheits- und Emissionskarten sowie die Blocksymbole zusammen. Windbewegte Grashalme, Himmel, Wasser, Feuer und die Reflexionsprojektion verwenden eigene Shader. Die Oberfläche, das Würfelsymbol und die Startszene sind für Würfelwild gestaltet. Die Startszene nutzt den normalen Generator und Renderer.

Das Sounddesign verwendet frei lizenzierte CC0-Aufnahmen und Effekte aus OpenGameArt und Freesound, darunter zwei Pakete von Kenney. Die Bearbeitungen für Würfelwild liegen als MP3 lokal vor. Web Audio mischt Schritte und Landungen nach Untergrund, dämpft das Wetter unter Dach und Wasser und spielt eigene Akzente für Aktionen und Erfolge. [Audioquellen und Lizenz](public/licenses/AUDIO-CREDITS.txt)

Die sammelbaren Nahrungspflanzen verwenden eigene prozedurale Pixelmuster und Farben. Aus denselben Mustern entstehen ihre Inventarsymbole. [Pflanzenmuster](src/render/materials/forage-surfaces.ts)

Die Fotos der Matterhorn-Nordwand und der Drei Zinnen dienten als Farbreferenz für verwitterte Alpenfelsen. Der Renderer verwendet eine eigene Palette aus gedämpften Grautönen und behält die lokal erzeugten Materialtexturen. [Matterhorn, Paul Asman und Jill Lenoble](https://commons.wikimedia.org/wiki/File:North_Face.jpg) · [Drei Zinnen, Marco (Satyricon86)](https://commons.wikimedia.org/wiki/File:Cima_Grande_di_Lavaredo.jpg)

Die Gebirgsformen vergleichen den Schichtkamm am Säntis, die Felswand am Eiger und die breite Eiskuppe des Mont Blanc. Als Gegengewicht dienten die Sommermatten der Seiser Alm, die bewaldete Kalkarena im Jura und das Engadiner Hochtal unter der Berninagruppe. Die Fotos waren visuelle Referenzen für die prozedurale Geländeform. [Säntis vom Lisengrat](https://www.dplate.de/alpine/alpstein/20150912) · [Eiger-Nordwand](https://commons.wikimedia.org/wiki/File:Eiger-Nordwand_IMG_9984.jpg) · [Mont Blanc](https://commons.wikimedia.org/wiki/File:Le_Mont_Blanc_seen_from_Aiguille_du_Midi.JPG) · [Seiser Alm](https://www.earthtrekkers.com/how-to-visit-alpe-di-siusi-seiser-alm/) · [Creux du Van](https://www.transn.ch/voyageurs/voyager/services-de-mobilite/courses-decoles/idees/) · [Engadin vom Muottas Muragl](https://www.engadin.ch/en/guide/mountains-railways/mountain-railway-tariffs/summer-tariffs-mountain-railways/summer-tariffs-muottas-muragl-alp-languard-chairlift)

Die Flächen des Schmelzofens sind prozedural erzeugt. Inventarsymbole für Barren und Metallwerkzeuge entstehen aus eigenen Canvas-Formen. In der Ich-Perspektive verwenden die Metallwerkzeuge die vorhandenen Werkzeugmodelle mit angepassten Materialien für die Metallköpfe. [Ofentextur](src/render/materials/furnace.ts) · [Metallsymbole](src/render/metal-icons.ts) · [Werkzeugmaterialien](src/render/held-tool.ts)

Kisten, Türen und Dekoblöcke verwenden eigene prozedurale Atlasflächen für Holzmaserung, Beschläge, Mauerfugen, Fliesen und Reliefs. Teppichmuster, Flechtwerk, Gitteröffnungen und leuchtende Laternenflächen entstehen aus denselben Verfahren. Canvas erzeugt die zugehörigen Inventarsymbole im Browser. [Kisten und Türen](src/render/materials/construction.ts) · [Dekorationsmuster](src/render/materials/decorations.ts) · [Inventarsymbole](src/render/textures.ts)

Die 271 Inselentwürfe entstehen aus eigenen Voxel-Bauplänen. Korallen, Perlmuscheln, Waldporlinge und Bakenfeuer verwenden lokal definierte Teilformen und prozedurale Materialflächen. Ihre Symbole projizieren dieselben Teilformen in Canvas. [Inselentwürfe](src/world/prefabs/island/catalog.ts) · [Materialflächen](src/render/materials/expedition-finishes.ts) · [Dekosymbole](src/render/decoration-icon.ts)

Für die Expeditionen dienten öffentliche Blizzard-Beschreibungen als Anregung für Landschaftskontraste und die Arten von Orten, die eine Reise lohnend machen. Das Inselnetz in Würfelwild setzt auf dauerhafte, frei erkundbare Ziele und unterschiedlich dichte Besiedlung. Die Namen, Landschaftsalgorithmen, Grundrisse, Materialmuster, Gegenstände und Rezepte entstanden im Repository. Verwendet wurden die öffentlichen Beschreibungen. Spielquellcode, Modelle, Bilder und Kartenlayouts von Blizzard wurden nicht übernommen. [Inselexpeditions-Vorschau](https://worldofwarcraft.blizzard.com/en-us/news/21664945) · [Neue Entwürfe](src/world/prefabs/island/definitions/expeditions) · [Materialmuster](src/render/materials/discovery-finishes.ts)

| Referenz | Motiv für Würfelwild | Eigener Fundort |
| --- | --- | --- |
| [Classic](https://worldofwarcraft.blizzard.com/en-us/news/23090134/wow-classic-primer-for-new-players) | Offenes Wegeland mit Höfen in der Hafermark | Wegbauernhof |
| [The Burning Crusade](https://worldofwarcraft.blizzard.com/en-us/news/23625673/world-of-warcraft-burning-crusade-classic-deep-dive) | Fremdartige Feuchtgebiete und Pilzfarben im Sporendelta | Sporenpfahlwerk |
| [Wrath of the Lich King](https://worldofwarcraft.blizzard.com/en-gb/news/23850850/wrath-classic-zone-guide-the-storm-peaks-and-icecrown) | Schnee, raues Gebirge und weite Wege am Reifgrat | Reifgrat-Signalwacht |
| [Cataclysm](https://worldofwarcraft.blizzard.com/en-us/news/24095666) | Versunkene Bauwerke und Meeresflora in den Flutgärten | Versunkener Perlenhof |
| [Mists of Pandaria](https://worldofwarcraft.blizzard.com/en-gb/news/24213958/unveiling-pandaria-a-journey-through-the-zones-of-mists-of-pandaria-classic) | Nebel, Hänge und Terrassengärten | Terrassenherberge |
| [Warlords of Draenor](https://worldofwarcraft.blizzard.com/en-us/news/15108050) | Felsnadeln und hoch gelegene Aussichtspunkte | Windmesser am Fels |
| [Legion](https://worldofwarcraft.blizzard.com/en-gb/news/20266226/legion-zone-overview-suramar) | Gärten und reich verzierte Stadtarchitektur | Bogenmarkt der Kupfergärten |
| [Battle for Azeroth](https://worldofwarcraft.blizzard.com/en-us/news/21952595) | Seefahrt, Werften und windgeprägte Küsten | Sturmwerft mit Bootsschuppen |
| [Shadowlands](https://worldofwarcraft.blizzard.com/en-us/news/23434527) | Nächtlicher Wald mit eigenleuchtender Flora | Lichterhain im Dämmerhain |
| [Dragonflight](https://worldofwarcraft.blizzard.com/en-us/news/23874317/adventure-lies-ahead-in-the-new-dragonflight-dungeons) | Offene windige Ebenen und gesetzte Steine | Windring auf den Donnerweiden |
| [The War Within](https://worldofwarcraft.blizzard.com/en-us/news/24125258) | Kristalle als Lichtquelle in steiniger Umgebung | Sonnenlinsengalerie |
| [Midnight](https://worldofwarcraft.blizzard.com/en-us/midnight) | Dichte, von Wurzeln geprägte Urwälder | Wurzelsteigen |
| [The Last Titan, Vorabankündigung](https://worldofwarcraft.blizzard.com/en-us/news/24301145) | Rückkehr in einen eisigen Norden als Ausgangsidee | Nordwerk-Speicher |

Die Beschreibung des Heulenden Fjords war die Referenz für den Wechsel zwischen steilen Küsten, Wald, offenen Hochweiden und befestigten Anlandungen. Für Windklamm wurden Verlauf und Höhenprofil des Fjords, die vier Baupläne, Flechtbandmuster und Materialien eigens entworfen. [Blizzards Zonenführer](https://worldofwarcraft.blizzard.com/en-gb/news/23816544/gu%C3%ADa-de-zonas-de-wrath-classic-tundra-boreal-y-fiordo-aquilonal) · [Fjordrelief](src/world/fjord-relief.ts) · [Fjordbauten](src/world/prefabs/island/definitions/fjord)

Für Rotbruch dienten Blizzards Beschreibungen einer kargen, zerbrochenen Landschaft mit befestigten Außenposten als Anregung. Die verzweigten Lavaspalten, Voxelbauwerke, Schwefelglasmuster, Wolken, Asche und Gluteffekte stammen aus eigener prozeduraler Gestaltung. [Blizzards Zonenbeschreibung](https://worldofwarcraft.blizzard.com/en-us/news/23670020/return-to-outland-on-june-1-in-burning-crusade-classic) · [Referenz zur Festung](https://worldofwarcraft.blizzard.com/en-us/news/19803331) · [Rotbruch-Entwürfe](src/world/prefabs/island/definitions/rift)

Für die städtischen Gebäude dienten historische Erker, dekorative Gesimse und Ladebuchten als architektonische Anregung. Die Voxel-Grundrisse, Ornamente, Möbel und Materialmuster wurden für Würfelwild entworfen. [National Park Service zu den Reihenhäusern in Greater U Street](https://npgallery.nps.gov/pdfhost/docs/NRHP/Text/98001557.pdf) · [Historic England zum ehemaligen Grape-Street-Lagerhaus](https://historicengland.org.uk/listing/the-list/list-entry/1457402?section=overview)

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

Die prozeduralen Figuren verwenden eigene Volksnamen, Voxel-Silhouetten, Pixelmuster und Farbpaletten. Als Anregung für die Garderobe dienten Ausrüstungsplätze und Outfits aus World of Warcraft, Färbekanäle aus Guild Wars 2 sowie speicherbare Erscheinungsbilder aus Final Fantasy XIV. [World of Warcraft](https://worldofwarcraft.blizzard.com/en-us/news/24244455/) · [Guild Wars 2](https://help.guildwars2.com/hc/en-us/articles/48855819746963-Feature-Explanation-Fashion-Templates) · [Final Fantasy XIV](https://na.finalfantasyxiv.com/lodestone/topics/detail/06944d892fd98cc00b2a28ff77edbafa4f7eef54)

Für die räumlichen Rüstungen dienten die klaren Schultersilhouetten der WoW-Klassensets, die übereinanderliegenden Flächen der schweren Guild-Wars-2-Rüstung, die gestaffelten Schulter- und Kragenformen aus AION Classic und AION 2 sowie die getrennten Hals- und Brustteile aus Final Fantasy XIV als Anregung. Würfelwild erzeugt seine Brustharnische, Lamellen, Spangen und Nieten aus eigenen profilierten Flächen. [World of Warcraft](https://news.blizzard.com/en-us/article/24244458/gear-up-with-new-pve-and-pvp-class-sets-in-midnight) · [Guild Wars 2](https://www.guildwars2.com/en/news/legendary-armor-is-coming-soon/) · [AION Classic](https://gameforge.com/en-US/play/aion_classic) · [AION 2](https://www.youtube.com/watch?v=O6vROK8qGS8) · [Final Fantasy XIV](https://na.finalfantasyxiv.com/lodestone/playguide/db/item/7ad03d848c3/)

Three.js rendert die Szene über WebGL2. Vite erzeugt den statischen Build. TypeScript, Vitest und fake-indexeddb gehören zur Entwicklungs- und Testumgebung. Die genauen Versionen stehen im Lockfile. Der Produktionsbuild enthält die [Lizenzhinweise zu Three.js und dem Vite-Polyfill](public/THIRD-PARTY-LICENSES.txt). [Three.js](https://threejs.org/docs/pages/WebGLRenderer) · [Vite](https://vite.dev/guide/) · [Vitest](https://vitest.dev/) · [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)

Die Entwicklungsabhängigkeiten Vite, Vitest und die Three.js-Typdefinitionen verwenden MIT. TypeScript und fake-indexeddb verwenden Apache-2.0. Die Lizenztexte sind in den jeweiligen npm-Paketen enthalten.

Der optionale serverseitige S3-Speicher verwendet das unter Apache-2.0 lizenzierte AWS SDK für JavaScript. Der SDK-Client stellt den allgemeinen Objektzugriff bereit, Würfelwild definiert das Format, die Wiederherstellung und die lokale Warteschlange. [AWS SDK für JavaScript](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/)

Nebelkrone greift das Motiv einer über dem Land aufragenden Nekropole auf. Die Moorterrassen, die Grundrisse mit begehbaren Treppen, die Schnitz- und Glasmuster sowie der Grablichthimmel und die Finsternis wurden eigens für Würfelwild entworfen. [Blizzards Beschreibung der Nekropole](https://worldofwarcraft.blizzard.com/en-us/news/23572632/wow-classic-naxxramas-is-now-live) · [Nebelkrone-Entwürfe](src/world/prefabs/island/definitions/nebelkrone)

Für Grauweite diente Desolace als Referenz für die karge Kalklandschaft mit Fossilien, Küstensiedlungen und grünen Wasserstellen. Relief, Wasserbecken, Baupläne und prozedurale Materialflächen wurden für Würfelwild entworfen. [Desolace-Zonenbeschreibung](https://warcraft.wiki.gg/wiki/Desolace) · [Grauweite-Entwürfe](src/world/prefabs/island/definitions/grauweite)

Kronenfall greift das Motiv der verfallenen Hauptstadt über tiefer liegenden Räumen aus Lordaeron auf. Festung, Thronsaal, Kapelle und Hof wurden als eigene Voxelbaupläne angelegt. Das Dornwappen, die Glasfarbe und die weiteren Materialmuster wurden für diese Insel gezeichnet oder prozedural erzeugt. [Blizzards Beschreibung der Ruinen](https://worldofwarcraft.blizzard.com/de-de/news/24301455) · [Kronenfall-Entwürfe](src/world/prefabs/island/definitions/kronenfall)

Für Generator 30 wurden Fotoquellen für Gelände, Materialwahl und Bauweisen verglichen. Die regionalen Entwürfe verwenden eigene Voxelpläne, vorhandene parametrische Voxelbauteile und lokal erzeugte Texturen. [Entwürfe](src/world/prefabs/island/definitions/regional) · [Materialdefinitionen](src/blocks/definitions/decoration/regional)

| Bildreferenz | Gestaltungsmotiv in Würfelwild |
|---|---|
| [Nationalpark Cinque Terre](https://www.parconazionale5terre.it/dettaglio.php?id=65103) | Terrassenstaffelung und warme Mauern am Olivenhang |
| [Rifugio Alimonta in den Dolomiten](https://www.campigliodolomiti.it/de/wanderroute/wanderung-zur-alimonta-hutte-rifugio-alimonta) | Kompakte Schutzhütten an steilen Flanken |
| [National Park Service · Jean Lafitte](https://www.nps.gov/jela/planyourvisit/hours.htm) | Stege und erhöhte Laufwege im Feuchtgebiet |
| [Havsutsikt · Tropische Küstenlebensräume](https://www.havet.nu/havsutsikt/artikel/lankar-i-tropiska-havslandskap) | Mangrovenkanäle und unterschiedliche Tiefenstufen im Riff |
| [Cape Evans · Historische Hütten](https://parkerlab.bio.uci.edu/nonscientific_adventures/HistoricHuts.html) | Wettergeschützte Unterstände in den kalten Biomen |
| [Waterfront Warehouse Courtyard](https://www.58fore.com/) | Ladebuchten und ein von Backstein geprägter Güterhof |
