# Fundorte der Insel-Prefabs

Für jeden der **503 Entwürfe** gibt es hier einen Fundort auf einer von **94 Inseln**. Die Orte stammen aus allen 56 Biomen und sind mit Generator 98 geprüft. Mit der Textsuche findest du Namen, IDs oder alle Ziele auf derselben Insel. Die [Inselwelt](inselwelt.md#zwischen-inseln-reisen) erklärt, wie der Generator die Bauplätze auswählt.

[Offenes Land (167)](#offenes-land) · [Wald (79)](#wald) · [Gebirge (94)](#gebirge) · [Stadt (12)](#stadt) · [Ufer (60)](#ufer) · [Flachwasser (40)](#flachwasser) · [Unter Wasser (51)](#unter-wasser)

Übernimm den ganzen Seed einschließlich der Dichte am Ende. Die Kantenlänge gilt für beide Seiten der Insel in Blöcken. Wähle bei **Organisch** die Form **Organische Küste**. Der Seed legt auch das Biom fest. Die Koordinaten zeigen den Bezugspunkt des Bauplans. Er kann in einem Fundament, im Fels oder unter Wasser liegen. Orientiere dich zuerst an X und Z und suche vor Ort den Eingang.

## Feldstudie

Alle Aufnahmen zeigen die Fundorte aus den Tabellen mit den Bäumen, Wegen und Nachbarn ihrer Insel. Die [Prüfszene](../scenes/feldstudie.ts) lässt sich etwa mit `npm run scene -- feldstudie --set ort=laube` wiederholen. Der kurze Name unter jedem Bild wählt die Ansicht. Weitere Aufnahmen zeigen [Wohnräume und Werkstätten](prefab-toolkit.md#sitzgruppen-und-bewohnte-räume) sowie [regionale Bauformen](prefab-toolkit.md#regionale-bauformen).

| Feldstudie · Ansicht A | Feldstudie · Ansicht B |
| --- | --- |
| ![Frühstückslaube am Feldrain im Biom Wüste](szenenbilder/feldstudie/laube.webp)<br>**Frühstückslaube am Feldrain** · Wüste · `laube` | ![Zwillinge am Saumpfad im Biom Perlenlagune](szenenbilder/feldstudie/mal.webp)<br>**Zwillinge am Saumpfad** · Perlenlagune · `mal` |
| ![Das schmale Lesetor im Biom Alpen](szenenbilder/feldstudie/tor.webp)<br>**Das schmale Lesetor** · Alpen · `tor` | ![Schattentisch der Schleierpilze im Biom Herbstwald](szenenbilder/feldstudie/beet.webp)<br>**Schattentisch der Schleierpilze** · Herbstwald · `beet` |
| ![Baumwacht am Harzpfad im Biom Mediterran](szenenbilder/feldstudie/turm.webp)<br>**Baumwacht am Harzpfad** · Mediterran · `turm` | ![Wurzelrat im Biom Gemäßigte Insel](szenenbilder/feldstudie/ring.webp)<br>**Wurzelrat** · Gemäßigte Insel · `ring` |
| ![Sennhof am Steinband im Biom Klippen](szenenbilder/feldstudie/hof.webp)<br>**Sennhof am Steinband** · Klippen · `hof` | ![Farnsteg der Waldkinder im Biom Birkenhain](szenenbilder/feldstudie/steg.webp)<br>**Farnsteg der Waldkinder** · Birkenhain · `steg` |
| ![Leuchtsäule im Biom Steppe](szenenbilder/feldstudie/warte.webp)<br>**Leuchtsäule** · Steppe · `warte` | ![Schwemmholzschuppen im Biom Mediterran](szenenbilder/feldstudie/pfahlhaus.webp)<br>**Schwemmholzschuppen** · Mediterran · `pfahlhaus` |
| ![Zahnwall im Biom Alpen](szenenbilder/feldstudie/mole.webp)<br>**Zahnwall** · Alpen · `mole` | ![Lotpfahl im Biom Südsee](szenenbilder/feldstudie/bake.webp)<br>**Lotpfahl** · Südsee · `bake` |
| ![Blaue Glyphenhalle im Biom Südsee](szenenbilder/feldstudie/tempel.webp)<br>**Blaue Glyphenhalle** · Südsee · `tempel` | ![Abgesackter Fischsteg im Biom Südsee](szenenbilder/feldstudie/kai.webp)<br>**Abgesackter Fischsteg** · Südsee · `kai` |

## Verzeichnis prüfen

Der [Katalogtest](../tests/prefab-atlas.test.ts) vergleicht bei jedem Lauf die Namen und IDs mit den Bauplänen. Mit `PREFAB_ATLAS=outpost-15 npm test -- tests/prefab-atlas.test.ts` kannst du einen Ort im erzeugten Gelände prüfen. Setze `PREFAB_ATLAS=all` für alle Inseln. Der Test kontrolliert zusätzlich Biom und Koordinaten, die gebauten Blöcke, Leitern, Kletterpflanzen, Truhen, Arbeitsplätze und freien Raum an den eingetragenen Zugängen.

## Offenes Land

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `regional-savanne-camp` | Akazienlager am Wildpfad | Savanne | `savanne:Feldstudie 1~reich` | 512 | Organisch | -55 / 38 / -10 |
| `kiln-8` | Alter Hüttenplatz | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -71 / 48 / -26 |
| `court-3` | Alter Werkhof | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | 17 / 54 / -87 |
| `expedition-airship-mast` | Ankermast an der Salzpfanne | Salzpfanne | `salzpfanne:Feldstudie 1~reich` | 512 | Organisch | -74 / 49 / -5 |
| `outpost-17` | Apfellaube der Einmacherin | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -129 / 51 / 28 |
| `appenzell-heidenhaus` | Appenzeller Heidenhaus | Alpen | `alpen:Feldstudie 1~reich` | 768 | Oval | 5 / 42 / -54 |
| `appenzell-kreuzfirsthof` | Appenzeller Kreuzfirsthof | Alpen | `alpen:Feldstudie 0~reich` | 1024 | Oval | -183 / 39 / 197 |
| `outpost-36` | Aquädukt der Ziegler | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -76 / 51 / 104 |
| `nebelkrone-ossuary` | Arkaden der Stille | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -28 / 57 / -92 |
| `kiln-6` | Aschekammer | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -66 / 37 / 139 |
| `regional-aschelande-kiln` | Aschenziegelei mit Windfang | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | -83 / 50 / -18 |
| `regional-nebelkrone-court` | Aufgebrochener Kreuzgang | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -100 / 56 / -59 |
| `regional-hafermark-refuge` | Backhaus der Kornstraße | Hafermark | `hafermark:Feldstudie 1~reich` | 512 | Organisch | 110 / 42 / 9 |
| `outpost-45` | Backhof der Nachteulen | Mediterran | `mediterran:Feldstudie 1~reich` | 512 | Organisch | -14 / 41 / -113 |
| `landmark-bauernhof` | Bauernhof mit Küchengarten | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -66 / 51 / 68 |
| `regional-mediterran-arcade` | Bernsteinloggia | Mediterran | `mediterran:Feldstudie 0~reich` | 512 | Oval | 77 / 59 / 41 |
| `regional-temperate-terrace` | Birnweghof | Gemäßigte Insel | `temperate:Feldstudie 1~reich` | 512 | Organisch | 26 / 45 / -37 |
| `court-6` | Bogenhof | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -42 / 34 / -194 |
| `expedition-copper-bazaar` | Bogenmarkt der Kupfergärten | Kupferarkaden | `kupferarkaden:Feldstudie 0~reich` | 512 | Oval | 54 / 92 / 12 |
| `outpost-33` | Bohlensteg der Wäscherinnen | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 46 / 39 / 78 |
| `kronenfall-hof` | Brachenhof | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -39 / 45 / 137 |
| `outpost-41` | Brennkreis der Scherbenleser | Savanne | `savanne:Feldstudie 1~reich` | 512 | Organisch | 53 / 42 / -51 |
| `well-8` | Brunnen mit Giebel | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -44 / 83 / -157 |
| `outpost-9` | Das schmale Lesetor | Alpen | `alpen:Feldstudie 1~reich` | 512 | Organisch | 34 / 45 / -51 |
| `landmark-platzdenkmal` | Denkmal der Inselpioniere | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -27 / 47 / -51 |
| `outpost-29` | Der grüne Taubenschlag | Steppe | `steppe:Feldstudie 1~reich` | 512 | Organisch | -20 / 41 / -39 |
| `outpost-27` | Der halbe Ausguck | Hafermark | `hafermark:Feldstudie 1~reich` | 512 | Organisch | -68 / 44 / 6 |
| `deutscher-bundestag` | Deutscher Bundestag (Reichstagsgebäude) | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 150 / 40 / -28 |
| `kiln-7` | Doppelter Ziegelofen | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 56 / 34 / 69 |
| `outpost-25` | Dornspalier der Nascher | Schlamm | `schlamm:Feldstudie 0~reich` | 512 | Oval | -79 / 51 / 11 |
| `monument-7` | Dreiflügeliges Wegekreuz | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -56 / 54 / 43 |
| `outpost-46` | Dreschplatz der vier Höfe | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | -70 / 38 / -140 |
| `outpost-10` | Durchlass der Heuwagen | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -107 / 51 / 103 |
| `dune-icehouse` | Eishaus der vier Krüge | Wüste | `wueste:Feldstudie 0~normal` | 768 | Oval | -63 / 49 / -174 |
| `outpost-48` | Farnhof der Heilerin | Steppe | `steppe:Feldstudie 0~reich` | 1024 | Oval | 8 / 41 / -257 |
| `outpost-21` | Farnwiege am Wegrand | Vulkan | `vulkan:Feldstudie 0~normal` | 768 | Oval | 122 / 39 / -123 |
| `kiln-1` | Feldbrennofen | Salzpfanne | `salzpfanne:Feldstudie 1~reich` | 512 | Organisch | -59 / 49 / -37 |
| `well-1` | Feldbrunnen | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 83 / 70 / 97 |
| `kronenfall-feste` | Feste Dornkrone | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 133 / 47 / -139 |
| `expedition-fire-temple` | Feuertempel der vier Bögen | Wüste | `wueste:Feldstudie 0~reich` | 512 | Oval | -53 / 48 / 2 |
| `outpost-15` | Frühstückslaube am Feldrain | Wüste | `wueste:Feldstudie 0~reich` | 512 | Oval | -43 / 47 / 99 |
| `outpost-34` | Fuderbrücke | Kronenfall | `kronenfall:Feldstudie 0~reich` | 512 | Oval | 37 / 50 / -90 |
| `expedition-kettle-inn` | Gasthof zum Kupferkessel | Herbstwald | `herbstwald:Feldstudie 0~reich` | 1024 | Oval | -138 / 47 / -33 |
| `regional-sonnengeoden-kiln` | Geodenschleiferei | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -81 / 58 / -42 |
| `regional-donnerweiden-camp` | Geschütztes Weidencamp | Donnerweiden | `donnerweiden:Feldstudie 0~reich` | 512 | Oval | -82 / 50 / -106 |
| `expedition-turf-gables` | Giebelzeile am Sodengang | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 110 / 65 / -90 |
| `regional-gipsduenen-court` | Gipshof der Wanderdünen | Gipsdünen | `gipsduenen:Feldstudie 0~reich` | 1024 | Oval | -244 / 48 / -52 |
| `kiln-3` | Glashütte | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -130 / 69 / 12 |
| `regional-basaltwueste-kiln` | Glaswerk der Basaltwüste | Basaltwüste | `basaltwueste:Feldstudie 0~reich` | 512 | Oval | -6 / 49 / -84 |
| `expedition-lava-belfry` | Glockenturm im Lavastrom | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | 61 / 38 / 46 |
| `expedition-griffin-roost` | Greifenhorst am Klippenwind | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -46 / 51 / -155 |
| `rift-green-kiln` | Grünbrandöfen | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | -48 / 79 / 4 |
| `outpost-16` | Grüner Gang der Hochzeitsgäste | Basaltwüste | `basaltwueste:Feldstudie 0~reich` | 512 | Oval | -86 / 44 / -9 |
| `regional-urban-warehouse` | Güterhof am Stadtrand | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 100 / 40 / -19 |
| `regional-hafermark-terrace` | Hafergarbenhof | Hafermark | `hafermark:Feldstudie 1~reich` | 512 | Organisch | -62 / 46 / 88 |
| `shadow-dial` | Haus der wandernden Stunde | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 70 / 58 / -89 |
| `court-8` | Hof der vier Tore | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 39 / 45 / -200 |
| `garden-7` | Hofgarten | Schlamm | `schlamm:Feldstudie 1~reich` | 1024 | Organisch | 222 / 39 / 67 |
| `expedition-echo-wall` | Horchmauer am zweiten Ruf | Gipsdünen | `gipsduenen:Feldstudie 0~reich` | 1024 | Oval | 33 / 52 / 64 |
| `outpost-32` | Irrlicht über dem Salzsee | Schlamm | `schlamm:Feldstudie 1~reich` | 1024 | Organisch | -172 / 42 / 182 |
| `nebelkrone-watch` | Irrlichtwarte | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -105 / 55 / 81 |
| `kiln-4` | Kalkofen | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -92 / 87 / 89 |
| `regional-grauweite-camp` | Kalkstaub-Karawanenlager | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | -56 / 49 / 58 |
| `kronenfall-kapelle` | Kapelle der stillen Ernte | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 100 / 52 / -180 |
| `court-7` | Karawanenrast | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -294 / 56 / -53 |
| `regional-wueste-arcade` | Karawanentor am Sandmeer | Wüste | `wueste:Feldstudie 0~reich` | 512 | Oval | 48 / 36 / 165 |
| `landmark-karawanserei` | Karawanserei am Handelsweg | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | -82 / 46 / 41 |
| `garden-2` | Kleine Hangbeete | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -86 / 61 / -95 |
| `court-4` | Kleiner Säulenmarkt | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | 67 / 42 / 55 |
| `koelner-dom` | Kölner Dom | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -58 / 70 / -111 |
| `expedition-corbel-tower-house` | Kragsteinhaus am halben Pass | Basaltwüste | `basaltwueste:Feldstudie 0~reich` | 512 | Oval | -32 / 45 / 88 |
| `outpost-43` | Kranz der Glühpilze | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 23 / 51 / -98 |
| `garden-4` | Kräuterterrasse | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 6 / 56 / -45 |
| `outpost-8` | Krugstraße der Wasserträger | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | 23 / 48 / -46 |
| `outpost-18` | Kühle Pilzkammer | Salzpfanne | `salzpfanne:Feldstudie 1~reich` | 512 | Organisch | 41 / 46 / -85 |
| `regional-kupferarkaden-kiln` | Kupferwerk am Grünen Tor | Kupferarkaden | `kupferarkaden:Feldstudie 0~reich` | 512 | Oval | 124 / 83 / -16 |
| `well-6` | Kupferzisterne | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -65 / 38 / 77 |
| `expedition-clan-domes` | Kuppelgehöft der Rostsippe | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 52 / 44 / -29 |
| `wall-1` | Lange Zinnenmauer | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -134 / 44 / 124 |
| `regional-windnadeln-camp` | Leezelt am Steinpfad | Windnadeln | `windnadeln:Feldstudie 1~reich` | 512 | Organisch | 40 / 51 / -23 |
| `regional-steppe-terrace` | Lehmhof der Grasmark | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 26 / 46 / -51 |
| `kiln-2` | Lehmofen am Rand | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | -79 / 40 / 29 |
| `garden-6` | Lehmterrassen | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 80 / 50 / -110 |
| `maras-seed-vault` | Maras Saatkammer unter Bims | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | 86 / 41 / -43 |
| `regional-kupferarkaden-arcade` | Marktpassage der Kupferschmiede | Kupferarkaden | `kupferarkaden:Feldstudie 0~reich` | 512 | Oval | 28 / 92 / -85 |
| `regional-marmorkarst-terrace` | Marmorischer Quellgarten | Marmorkarst | `marmorkarst:Merets Probe 47~reich` | 768 | Oval | -54 / 39 / -115 |
| `expedition-moon-stepwell` | Mondbrunnen der Silbertreppen | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | 116 / 49 / -2 |
| `expedition-marsh-gas-bell` | Moorlichtglocke am Blasengrund | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | 71 / 42 / -104 |
| `outpost-11` | Moospforte am alten Rain | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -90 / 59 / -75 |
| `outpost-4` | Moosrücken | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | 135 / 57 / -55 |
| `shar-musikarena` | Musikarena SHAR | Steppe | `steppe:Feldstudie 1~reich` | 512 | Organisch | -57 / 50 / 5 |
| `alpen-nevera` | Nevèra vom letzten Schnee | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | 57 / 52 / 79 |
| `regional-vulkan-court` | Obsidianhof am Ascheweg | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | -53 / 40 / 43 |
| `outpost-26` | Pflaumentreppe | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 104 / 76 / 172 |
| `outpost-23` | Pilzkeller unter freiem Himmel | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -248 / 45 / -9 |
| `monument-8` | Platz der Windrosen | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | -127 / 38 / -80 |
| `winterlande-aurora-weavery` | Polarlicht-Weberei | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | -38 / 37 / 94 |
| `well-7` | Quellhof | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -55 / 48 / 50 |
| `outpost-39` | Ring der sieben Rufe | Aschelande | `aschelande:Feldstudie 1~reich` | 1024 | Organisch | 43 / 38 / 10 |
| `rift-fossil-quarry` | Rippenfeld | Rotbruch | `rotbruch:Feldstudie 1~reich` | 1024 | Organisch | -45 / 49 / -81 |
| `grauweite-ripprast` | Rippenrast | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 100 / 53 / 2 |
| `monument-3` | Roter Torso | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | -80 / 53 / 20 |
| `court-5` | Ruine einer Herberge | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 38 / 50 / -31 |
| `outpost-22` | Saatrinnen am Dreschplatz | Kreidebruch | `kreidebruch:Feldstudie 1~reich` | 1024 | Organisch | 90 / 46 / 174 |
| `regional-salzpfanne-terrace` | Salzsiederhof mit Trockenbeeten | Salzpfanne | `salzpfanne:Feldstudie 1~reich` | 512 | Organisch | 70 / 54 / -69 |
| `regional-grauweite-court` | Schalenhof der Grauweite | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 46 / 53 / -78 |
| `regional-wueste-camp` | Schattenlager der Dünen | Wüste | `wueste:Feldstudie 0~reich` | 512 | Oval | 22 / 46 / -119 |
| `outpost-5` | Schattenmaß der Mittagsrast | Tafelkrone | `tafelkrone:Feldstudie 0~normal` | 768 | Oval | -1 / 43 / -75 |
| `court-1` | Schattiger Innenhof | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 98 / 51 / 29 |
| `landmark-scheune` | Scheune mit Heuboden | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | 108 / 37 / 114 |
| `alpen-schichtbad` | Schichtbad an der Quellfuge | Alpen | `alpen:Quellstimme 27~reich` | 768 | Oval | -156 / 45 / -42 |
| `expedition-reed-hall` | Schilfhalle der Moorfischer | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 64 / 34 / 76 |
| `regional-rotbruch-kiln` | Schlackenschmelze am Bruch | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | 64 / 65 / -1 |
| `regional-aschelande-camp` | Schutzlager an der Bimswand | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | 105 / 44 / -11 |
| `nebelkrone-abbey` | Schwebende Abtei | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | 78 / 52 / 21 |
| `expedition-sister-warft` | Schwesternwarft über dem Watt | Schlamm | `schlamm:Feldstudie 1~reich` | 1024 | Organisch | -39 / 38 / 280 |
| `outpost-40` | Sonnenkreis der Feldmesser | Gipsdünen | `gipsduenen:Feldstudie 0~reich` | 1024 | Oval | 109 / 82 / 100 |
| `monument-1` | Sonnentor | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -164 / 46 / 144 |
| `mirror-cistern` | Spiegelzisterne unter der Karstrose | Marmorkarst | `marmorkarst:Merets Probe 47~reich` | 768 | Oval | -83 / 38 / -112 |
| `expedition-spore-boardwalk` | Sporenpfahlwerk | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -8 / 49 / -73 |
| `expedition-stave-hall` | Stabhalle am Frostfjord | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | -48 / 50 / -100 |
| `regional-urban-kiln` | Städtische Klinkerbrennerei | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 32 / 35 / -119 |
| `well-4` | Steinernes Wasserhaus | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | -96 / 48 / -85 |
| `garden-3` | Steingarten | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | -63 / 61 / -22 |
| `outpost-1` | Steinmann der Heimkehrenden | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -203 / 60 / 75 |
| `monument-6` | Stille Wache | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 108 / 57 / -81 |
| `expedition-rain-temple` | Stufentempel der Regenhüter | Regenwald | `regenwald:Feldstudie 0~vereinzelt` | 512 | Oval | 66 / 44 / -33 |
| `regional-donnerweiden-lookout` | Sturmwarte der Donnerweiden | Donnerweiden | `donnerweiden:Feldstudie 0~reich` | 512 | Oval | -86 / 50 / 41 |
| `regional-winterlande-refuge` | Tauwetterhütte | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | 47 / 60 / -92 |
| `expedition-terrace-villa` | Terrassenherberge | Nebelterrassen | `nebelterrassen:Expedition 0~reich` | 1024 | Oval | 243 / 60 / 3 |
| `regional-tafelkrone-terrace` | Terrassenlager der Rotkante | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 119 / 51 / -77 |
| `well-5` | Tiefer Dorfbrunnen | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | 53 / 43 / -75 |
| `kiln-5` | Töpferstätte | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 61 / 53 / 27 |
| `outpost-49` | Töpferwinkel | Frostfjord | `frostfjord:Stadtreise 27~reich` | 768 | Oval | 99 / 47 / 82 |
| `monument-5` | Tor der Jahreszeiten | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -51 / 50 / 39 |
| `court-9` | Totemlanghaus | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -27 / 52 / -33 |
| `garden-8` | Umfriedeter Saatgarten | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | 110 / 57 / -39 |
| `regional-kronenfall-arcade` | Verfallener Wachhof | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -105 / 71 / -16 |
| `regional-kupfercanyon-kiln` | Verlassene Kupferschmelze | Kupfercanyon | `kupfercanyon:Feldstudie 0~reich` | 512 | Oval | -73 / 69 / -2 |
| `court-2` | Verlassener Marktstand | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -56 / 34 / -191 |
| `nebelkrone-crypt` | Versunkene Gruft | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -62 / 52 / 44 |
| `kronenfall-wegschrein` | Verwilderter Wegschrein | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 167 / 69 / 23 |
| `garden-5` | Verwildertes Beetlabyrinth | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -177 / 39 / -123 |
| `regional-steppe-camp` | Viehweg am Ockerwall | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 86 / 43 / -77 |
| `landmark-mosaikvilla` | Villa mit Mosaikhof | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -13 / 54 / -60 |
| `regional-sporendelta-court` | Violetter Sporenring | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -49 / 45 / -73 |
| `regional-nebelkrone-arcade` | Wachtgang der Totenlaternen | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | 65 / 51 / 65 |
| `garden-1` | Wanderergärtchen | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -51 / 43 / 108 |
| `monument-2` | Wanderermal | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 60 / 41 / -12 |
| `well-2` | Wanderertrog | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -295 / 43 / 21 |
| `expedition-wayfarer-farm` | Wegbauernhof mit Kornmühle | Hafermark | `hafermark:Feldstudie 1~reich` | 512 | Organisch | 66 / 76 / 115 |
| `regional-gipsduenen-camp` | Weiße Leinwandstation | Gipsdünen | `gipsduenen:Feldstudie 0~reich` | 1024 | Oval | 138 / 78 / -44 |
| `regional-birkenhain-terrace` | Weißholz-Trockenhof | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -195 / 77 / -101 |
| `court-10` | Wiesenlager | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 134 / 39 / -2 |
| `expedition-thunder-ring` | Windring | Donnerweiden | `donnerweiden:Feldstudie 0~reich` | 512 | Oval | 77 / 48 / 96 |
| `expedition-ziggurat` | Zikkurat der Abendsterne | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | -25 / 44 / -82 |
| `expedition-windtower-counting-house` | Zählhaus am Windturm | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | -77 / 38 / -60 |
| `outpost-3` | Zählmauer der Brenner | Donnerweiden | `donnerweiden:Feldstudie 0~reich` | 512 | Oval | -58 / 50 / -134 |
| `landmark-zeltlager` | Zeltlager am Wanderweg | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 34 / 59 / -101 |
| `outpost-28` | Ziegelwarte der Köhler | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | 124 / 41 / -33 |
| `regional-schlamm-kiln` | Zieglerei am Watt | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | 86 / 33 / -72 |
| `kronenfall-zisterne` | Zisterne am alten Markt | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 170 / 73 / -28 |
| `well-3` | Zisterne mit Laubdach | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -121 / 57 / 19 |
| `outpost-12` | Zolltor der Ofenstadt | Kupferarkaden | `kupferarkaden:Feldstudie 0~reich` | 512 | Oval | 69 / 92 / -78 |
| `klopfstein-mill` | Zweiradmühle am Klopfstein | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | 42 / 53 / 129 |
| `outpost-2` | Zwillinge am Saumpfad | Perlenlagune | `perlenlagune:Feldstudie 1~reich` | 512 | Organisch | -97 / 47 / -44 |
| `monument-4` | Zwillingsstele | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | 55 / 36 / 13 |

## Wald

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `regional-herbstwald-terrace` | Ahornobstgarten | Herbstwald | `herbstwald:Feldstudie 0~reich` | 512 | Oval | -72 / 47 / -88 |
| `regional-wurzelwildnis-court` | Alter Wurzelwall mit Tor | Wurzelwildnis | `wurzelwildnis:Feldstudie 1~reich` | 512 | Organisch | 101 / 65 / -15 |
| `outpost-30` | Baumwacht am Harzpfad | Mediterran | `mediterran:Feldstudie 0~reich` | 512 | Oval | -83 / 60 / 5 |
| `woodland-hut-3` | Baumwarte | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | 28 / 43 / -100 |
| `fallen-log-2` | Bemooster Windwurf | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -94 / 32 / 0 |
| `regional-birkenhain-refuge` | Birkenrindenküche | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 5 / 36 / -249 |
| `outpost-13` | Blättertor der Vogelfänger | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | -80 / 40 / 6 |
| `woodland-hut-7` | Bretterhaus in den Kronen | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 69 / 80 / -153 |
| `bridge-6` | Brücke mit Laternen | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -40 / 39 / 77 |
| `regional-daemmerhain-court` | Dämmerhof der Nachtblüten | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | -52 / 45 / -8 |
| `regional-ebenholzdschungel-span` | Ebenholzbrücke am Wipfel | Ebenholzdschungel | `ebenholzdschungel:Feldstudie 0~normal` | 768 | Oval | -129 / 48 / -2 |
| `woodland-ruin-2` | Efeutreppe | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | -79 / 46 / -48 |
| `woodland-ruin-1` | Eingewachsener Wegebogen | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 43 / 51 / -115 |
| `outpost-38` | Farnsteg der Waldkinder | Birkenhain | `birkenhain:Feldstudie 0~reich` | 512 | Oval | 64 / 37 / -43 |
| `grove-6` | Flechtenlabyrinth | Königsgipfel | `koenigsgipfel:Feldstudie 0~reich` | 512 | Oval | 13 / 38 / -69 |
| `woodland-hut-5` | Forststation | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | -83 / 44 / 4 |
| `bridge-3` | Gebrochener Knüppeldamm | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -276 / 40 / -30 |
| `fallen-log-3` | Gespaltener Riesenstamm | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | 57 / 72 / 141 |
| `landmark-forsthaus` | Großes Forsthaus | Mammutwald | `mammutwald:Feldstudie 0~reich` | 1024 | Oval | -147 / 39 / -178 |
| `grove-7` | Grünes Dach | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | -80 / 56 / -6 |
| `regional-nadelwald-refuge` | Harzhütte der Hochfichten | Nadelwald | `nadelwald:Feldstudie 1~reich` | 512 | Organisch | -52 / 63 / -99 |
| `regional-zedernhochland-lookout` | Harzpfad-Warte | Zedernhochland | `zedernhochland:Feldstudie 0~normal` | 768 | Oval | 136 / 38 / -39 |
| `regional-temperate-refuge` | Heckenhütte | Gemäßigte Insel | `temperate:Feldstudie 1~reich` | 512 | Organisch | -109 / 39 / 31 |
| `outpost-19` | Hobelbank unterm Schindeldach | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 59 / 53 / 19 |
| `bridge-4` | Hochpfad | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 315 / 42 / 24 |
| `woodland-hut-8` | Hochsitz am Waldrand | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | -110 / 57 / -1 |
| `outpost-47` | Hof der Harzbinder | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 227 / 47 / 108 |
| `woodland-hut-6` | Hütte am Wildwechsel | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | -83 / 43 / 54 |
| `fallen-log-4` | Käferholz | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -298 / 38 / 109 |
| `grove-3` | Kleiner Farnhof | Herbstwald | `herbstwald:Feldstudie 0~reich` | 512 | Oval | 81 / 59 / -50 |
| `regional-nadelwald-kiln` | Köhlerhaus an der Fichtenrinne | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | -140 / 39 / 123 |
| `woodland-hut-4` | Köhlerunterstand | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -209 / 35 / 56 |
| `mammutwald-crown-post` | Kronenpost am Roten Siegel | Mammutwald | `mammutwald:Feldstudie 0~reich` | 1024 | Oval | 128 / 40 / -76 |
| `bridge-8` | Kronensteg | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 84 / 48 / 103 |
| `regional-regenwald-lookout` | Kronenwarte am Farnhang | Regenwald | `regenwald:Feldstudie 1~reich` | 512 | Organisch | -43 / 41 / -49 |
| `regional-herbstwald-refuge` | Laubwindhaus | Herbstwald | `herbstwald:Feldstudie 0~reich` | 512 | Oval | 72 / 44 / 25 |
| `regional-ebenholzdschungel-court` | Lianenhof am Schwarzwasser | Ebenholzdschungel | `ebenholzdschungel:Feldstudie 0~normal` | 768 | Oval | -177 / 62 / -62 |
| `expedition-gloam-grove` | Lichterhain | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | 60 / 43 / -17 |
| `woodland-ruin-3` | Mauerrest im Unterholz | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | -48 / 39 / 3 |
| `expedition-moth-house` | Nachtfalterhaus der Dochtzählerin | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | -43 / 45 / 28 |
| `regional-nebelwald-court` | Nebelbecken mit Gedenkstein | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | -27 / 57 / -53 |
| `regional-nebelterrassen-terrace` | Nebelhänge mit Treppengarten | Nebelterrassen | `nebelterrassen:Feldstudie 0~normal` | 768 | Oval | 151 / 45 / 54 |
| `grove-1` | Pilzinseln im Moos | Zedernhochland | `zedernhochland:Feldstudie 0~normal` | 768 | Oval | -39 / 48 / 19 |
| `grove-4` | Pilzring | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -253 / 36 / 69 |
| `woodland-ruin-6` | Rankenportal | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 72 / 46 / -57 |
| `expedition-horse-whim` | Rossgöpel am Knopfschacht | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | -159 / 39 / -10 |
| `regional-mammutwald-lookout` | Rotholzkrone mit Rundgang | Mammutwald | `mammutwald:Feldstudie 0~reich` | 1024 | Oval | -76 / 38 / 345 |
| `expedition-call-tower` | Rufturm der sieben Dächer | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 171 / 41 / 17 |
| `landmark-saegehaus` | Sägehaus mit Holzlager | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -281 / 38 / 83 |
| `outpost-24` | Schattentisch der Schleierpilze | Herbstwald | `herbstwald:Feldstudie 0~reich` | 512 | Oval | 29 / 66 / -76 |
| `fallen-log-7` | Schneebruch | Hafermark | `hafermark:Feldstudie 1~reich` | 512 | Organisch | -98 / 40 / 43 |
| `grove-8` | Sporenlichtung | Regenwald | `regenwald:Feldstudie 1~reich` | 512 | Organisch | 44 / 43 / 33 |
| `bridge-2` | Steg über die Farne | Herbstwald | `herbstwald:Feldstudie 0~reich` | 1024 | Oval | 138 / 83 / -149 |
| `fallen-log-8` | Sturmholzgruppe | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | -144 / 44 / -61 |
| `regional-smaragdtal-refuge` | Talhaus der Steinsucher | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -45 / 49 / 86 |
| `regional-nebelwald-terrace` | Tauhof im Nebelwald | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | -133 / 66 / 117 |
| `bridge-1` | Totholzsteg | Zedernhochland | `zedernhochland:Feldstudie 0~normal` | 768 | Oval | -144 / 61 / 65 |
| `regional-regenwald-court` | Überwucherter Farnschrein | Regenwald | `regenwald:Feldstudie 1~reich` | 512 | Organisch | -5 / 59 / -103 |
| `fallen-log-5` | Umgestürzte Hohlbuche | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 81 / 58 / -88 |
| `woodland-ruin-8` | Verschlucktes Stadttor | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -102 / 36 / 43 |
| `woodland-hut-2` | Versteck für Vogelbeobachter | Mediterran | `mediterran:Feldstudie 0~reich` | 512 | Oval | -1 / 54 / -102 |
| `woodland-ruin-7` | Verwachsener Hof | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | -89 / 46 / 129 |
| `grove-5` | Verwilderter Obsthof | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | -52 / 68 / -99 |
| `bridge-5` | Waldbrückchen | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | 50 / 49 / -202 |
| `regional-daemmerhain-refuge` | Waldhaus der Sporenkundler | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | -93 / 37 / -81 |
| `woodland-ruin-5` | Waldkapelle | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -90 / 48 / 44 |
| `woodland-hut-1` | Waldschuppen | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 138 / 43 / 46 |
| `outpost-35` | Weidenflechtsteg | Dämmerhain | `daemmerhain:Feldstudie 0~reich` | 512 | Oval | 88 / 43 / 6 |
| `regional-sumpf-lookout` | Weidenhorst | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 52 / 43 / -35 |
| `fallen-log-6` | Wipfel im Unterholz | Donnerweiden | `donnerweiden:Feldstudie 0~reich` | 512 | Oval | -101 / 50 / -59 |
| `grove-2` | Wurzelhain | Nadelwald | `nadelwald:Feldstudie 0~normal` | 768 | Oval | -126 / 42 / 51 |
| `outpost-6` | Wurzelhand | Ebenholzdschungel | `ebenholzdschungel:Feldstudie 0~normal` | 768 | Oval | 85 / 53 / 156 |
| `regional-mammutwald-refuge` | Wurzelhaus der Riesenbäume | Mammutwald | `mammutwald:Feldstudie 0~reich` | 1024 | Oval | -195 / 50 / -78 |
| `woodland-ruin-4` | Wurzelkloster | Mammutwald | `mammutwald:Feldstudie 0~reich` | 1024 | Oval | 130 / 48 / -256 |
| `fallen-log-1` | Wurzelplatte im Dickicht | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | 114 / 53 / -39 |
| `outpost-42` | Wurzelrat | Gemäßigte Insel | `temperate:Feldstudie 0~reich` | 512 | Oval | 35 / 37 / 94 |
| `expedition-root-perches` | Wurzelsteigen | Wurzelwildnis | `wurzelwildnis:Feldstudie 0~reich` | 512 | Oval | 42 / 67 / -60 |
| `bridge-7` | Wurzelviadukt | Frostfjord | `frostfjord:Stadtreise 7~reich` | 768 | Oval | -112 / 57 / 125 |
| `regional-wurzelwildnis-span` | Wurzelwildnis-Kronendach | Wurzelwildnis | `wurzelwildnis:Feldstudie 0~reich` | 512 | Oval | -35 / 53 / 59 |

## Gebirge

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `observatory-4` | Aussichtskanzel | Schlamm | `schlamm:Feldstudie 1~reich` | 1024 | Organisch | -42 / 89 / -59 |
| `wall-2` | Bergrücken der Zinnen | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -53 / 71 / 118 |
| `refuge-1` | Biwak am Hang | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -48 / 64 / 4 |
| `rock-window-7` | Doppelbogen am Grat | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | 6 / 72 / -120 |
| `summit-marker-3` | Dreifacher Steinmann | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | -106 / 56 / -17 |
| `summit-marker-2` | Falkenstein | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -129 / 57 / 84 |
| `rock-window-1` | Felsenauge | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -172 / 69 / 47 |
| `rock-window-3` | Felsnadelpaar | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | 44 / 141 / -185 |
| `rift-split-needle` | Gespaltene Brandnadel | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | 54 / 66 / -16 |
| `landmark-gipfelwarte` | Gipfelwarte mit Himmelskuppel | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 22 / 58 / -131 |
| `expedition-glass-bud` | Glashaus der stillen Steine | Kristallhochland | `kristallhochland:Feldstudie 1~normal` | 768 | Organisch | 126 / 119 / -10 |
| `regional-vulkan-kiln` | Glutwarte mit Doppelkamin | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | -51 / 83 / -57 |
| `refuge-5` | Gratbastion | Nordwerk | `nordwerk:Feldstudie 0~reich` | 512 | Oval | -86 / 74 / -6 |
| `regional-marmorkarst-court` | Gratforum aus Travertin | Marmorkarst | `marmorkarst:Merets Probe 47~reich` | 768 | Oval | -151 / 97 / -44 |
| `summit-marker-8` | Gratwächter | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -132 / 64 / -61 |
| `outpost-31` | Gratwarte der Wolkenzähler | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 87 / 67 / -167 |
| `regional-reifgrat-lookout` | Hangdeck der Wetterkundler | Reifgrat | `reifgrat:Feldstudie 0~reich` | 512 | Oval | -43 / 67 / -79 |
| `landmark-hangkloster` | Hangkloster mit Felskammern | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 58 / 61 / -153 |
| `outpost-20` | Hanglaube der Frühaufsteher | Kristallhochland | `kristallhochland:Feldstudie 1~normal` | 768 | Organisch | 162 / 118 / 1 |
| `alpen-putzsterne` | Haus der drei Putzsterne | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | 52 / 65 / 35 |
| `observatory-2` | Himmelskreis | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -147 / 57 / 9 |
| `refuge-8` | Hochwacht | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 115 / 68 / 93 |
| `regional-windklamm-refuge` | Hochweidehaus über der Klamm | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -252 / 125 / -49 |
| `regional-sonnengeoden-court` | Hof der Sonnenlinsen | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 106 / 58 / 24 |
| `alpen-letzte-schale` | Hospiz zur letzten Schale | Alpen | `alpen:Feldstudie 0~reich` | 1024 | Oval | -260 / 58 / 117 |
| `rock-window-4` | Kalkfenster | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | 129 / 67 / -52 |
| `grauweite-windwarte` | Kalkgratwarte | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 88 / 58 / 86 |
| `outpost-37` | Kanzel über der Scharte | Kristallhochland | `kristallhochland:Feldstudie 1~normal` | 768 | Organisch | -190 / 60 / 15 |
| `alpen-kehrbogen` | Kehrbogen der roten Lore | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -57 / 134 / -143 |
| `expedition-notch-tower` | Kerbturm der Truhenschreinerin | Zedernhochland | `zedernhochland:Feldstudie 1~normal` | 768 | Organisch | 77 / 118 / 13 |
| `refuge-3` | Kleine Almhütte | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -243 / 71 / 210 |
| `regional-koenigsgipfel-lookout` | Königswarte mit Rundbalkon | Königsgipfel | `koenigsgipfel:Feldstudie 0~normal` | 768 | Oval | -91 / 58 / -101 |
| `regional-klippen-arcade` | Kreidepass mit Felsbogen | Klippen | `klippen:Stadtreise 0~reich` | 768 | Oval | 61 / 65 / -106 |
| `mine-5` | Kupferhalde | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -196 / 74 / 3 |
| `regional-kupfercanyon-lookout` | Kupferspur-Aussicht | Kupfercanyon | `kupfercanyon:Feldstudie 0~reich` | 512 | Oval | -53 / 61 / -28 |
| `regional-alpen-refuge` | Lärchenjochhütte | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -141 / 176 / -30 |
| `refuge-7` | Laternenhütte | Nadelwald | `nadelwald:Feldstudie 1~reich` | 512 | Organisch | 49 / 122 / 102 |
| `observatory-5` | Mondwarte | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | -51 / 78 / 4 |
| `mine-3` | Mundloch mit Seilpfosten | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | -155 / 64 / -116 |
| `expedition-north-reservoir` | Nordwerk-Speicher | Nordwerk | `nordwerk:Feldstudie 0~reich` | 512 | Oval | -101 / 83 / 59 |
| `regional-nordwerk-refuge` | Nordwerk-Versorgungshaus | Nordwerk | `nordwerk:Feldstudie 0~reich` | 512 | Oval | 53 / 75 / -53 |
| `alpen-gratoberlicht` | Oberlicht vom Gletschergrat | Alpen | `alpen:Feldstudie 10~reich` | 768 | Oval | 81 / 145 / -76 |
| `regional-winterlande-lookout` | Polarsternwacht | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | 75 / 64 / -39 |
| `regional-kristallhochland-court` | Prismenhof am Kristallpfad | Kristallhochland | `kristallhochland:Feldstudie 0~reich` | 512 | Oval | 68 / 73 / 0 |
| `regional-kristallhochland-refuge` | Quarzgrathaus | Kristallhochland | `kristallhochland:Feldstudie 1~normal` | 768 | Organisch | 133 / 60 / -104 |
| `mine-2` | Quarzschürfe | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -29 / 57 / -112 |
| `regional-nebelterrassen-refuge` | Regenherberge am Saum | Nebelterrassen | `nebelterrassen:Feldstudie 0~normal` | 768 | Oval | -113 / 90 / 69 |
| `expedition-rime-signal` | Reifgrat-Signalwacht | Reifgrat | `reifgrat:Feldstudie 0~normal` | 768 | Oval | -41 / 61 / 193 |
| `expedition-bolt-lane` | Riegelgasse im Kreidehang | Kreidebruch | `kreidebruch:Feldstudie 1~reich` | 1024 | Organisch | -218 / 181 / 125 |
| `regional-koenigsgipfel-refuge` | Schartenhaus am Königspfad | Königsgipfel | `koenigsgipfel:Feldstudie 0~reich` | 512 | Oval | 62 / 62 / -111 |
| `outpost-7` | Schieferkamm der Schneeleser | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | 54 / 59 / -8 |
| `rock-window-2` | Schiefertor | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | -36 / 70 / 31 |
| `refuge-2` | Schieferunterstand | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 88 / 57 / -111 |
| `rift-slag-fort` | Schlackenfeste | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | 34 / 120 / 53 |
| `summit-marker-6` | Schneekrone | Wurzelwildnis | `wurzelwildnis:Feldstudie 0~reich` | 512 | Oval | 57 / 68 / -33 |
| `regional-reifgrat-refuge` | Schneepasshütte am Reifgrat | Reifgrat | `reifgrat:Feldstudie 0~reich` | 512 | Oval | -36 / 69 / 99 |
| `regional-rotbruch-court` | Schwarze Signalstätte | Rotbruch | `rotbruch:Feldstudie 1~reich` | 512 | Organisch | 34 / 72 / -97 |
| `regional-basaltwueste-court` | Schwarzer Säulenpass | Basaltwüste | `basaltwueste:Feldstudie 0~reich` | 512 | Oval | 57 / 78 / -21 |
| `refuge-4` | Sennerei | Kupferarkaden | `kupferarkaden:Feldstudie 0~reich` | 512 | Oval | -76 / 100 / 67 |
| `outpost-50` | Sennhof am Steinband | Klippen | `klippen:Feldstudie 0~reich` | 512 | Oval | 62 / 63 / 53 |
| `regional-smaragdtal-terrace` | Smaragdterrassen der Quellfinder | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | 10 / 70 / -60 |
| `rock-window-6` | Sonnenfenster | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | 325 / 62 / 101 |
| `expedition-sunlens-gallery` | Sonnenlinsengalerie | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 1 / 59 / -107 |
| `observatory-6` | Sonnenrad auf dem Gipfel | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -77 / 58 / 78 |
| `observatory-1` | Sonnenvisier | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 46 / 70 / 156 |
| `alpen-hausmarkenstadel` | Stadel der verlorenen Hausmarke | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -114 / 134 / 87 |
| `regional-alpen-lookout` | Steinbockwarte | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | 113 / 56 / 43 |
| `mine-4` | Steinbruchstollen | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -80 / 128 / 76 |
| `rock-window-8` | Steintor im Hochland | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -82 / 64 / 110 |
| `observatory-7` | Sternentreppe | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 106 / 79 / -156 |
| `outpost-44` | Sternloch am Grat | Nordwerk | `nordwerk:Feldstudie 0~reich` | 512 | Oval | 2 / 78 / -43 |
| `observatory-3` | Sternwacht | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | 113 / 58 / -95 |
| `expedition-dragon-kiln` | Stufenofen der grünen Schüsseln | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | 31 / 72 / -38 |
| `summit-marker-4` | Sturmsäule | Nebelkrone | `nebelkrone:Feldstudie 0~reich` | 512 | Oval | -75 / 57 / -23 |
| `suonensteg` | Suonensteg am Dursthang | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -109 / 146 / 24 |
| `mine-6` | Tagebruch | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -11 / 56 / -40 |
| `mine-8` | Verlassene Kristallzeche | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -76 / 83 / -176 |
| `mine-1` | Verlassener Stolleneingang | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 33 / 59 / -81 |
| `mine-7` | Verschüttete Silbergrube | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 264 / 57 / -79 |
| `summit-marker-1` | Wegstein am Grat | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -40 / 74 / 125 |
| `regional-kreidebruch-court` | Weißes Tor über dem Kreidebruch | Kreidebruch | `kreidebruch:Feldstudie 1~reich` | 1024 | Organisch | -231 / 152 / -166 |
| `observatory-8` | Wetterwarte | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 13 / 60 / -71 |
| `rock-window-5` | Windbogen | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | -34 / 118 / -113 |
| `outpost-14` | Windjoch der Passgänger | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -53 / 59 / -95 |
| `expedition-wind-station` | Windmesser am Fels | Windnadeln | `windnadeln:Feldstudie 0~reich` | 512 | Oval | -48 / 113 / -37 |
| `regional-windnadeln-lookout` | Windnadel-Observatorium | Windnadeln | `windnadeln:Feldstudie 0~reich` | 512 | Oval | 43 / 114 / -84 |
| `fjord-windstone-tower` | Windsteinwarte | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -105 / 140 / -178 |
| `fjord-windbreak-hall` | Windwehr mit Hocheingang | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -127 / 139 / -197 |
| `refuge-6` | Winterlager | Rotbruch | `rotbruch:Feldstudie 1~reich` | 1024 | Organisch | 45 / 121 / 84 |
| `alpen-wolkenbriefwarte` | Wolkenbriefwarte | Alpen | `alpen:Kehrrötel 106~reich` | 768 | Oval | -104 / 158 / -98 |
| `summit-marker-7` | Wolkenobelisk | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 56 / 63 / -42 |
| `summit-marker-5` | Wunschsteine | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -157 / 61 / -274 |
| `regional-zedernhochland-refuge` | Zedernpasshaus | Zedernhochland | `zedernhochland:Feldstudie 0~normal` | 768 | Oval | 74 / 74 / -122 |
| `regional-tafelkrone-lookout` | Zinnenwarte auf der Tafelkrone | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -128 / 58 / 70 |

## Stadt

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `urban-druckerei` | Alte Druckerei | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 42 / 39 / -42 |
| `urban-erkerhaus` | Backstein-Erkerhaus | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -14 / 39 / -14 |
| `urban-brunnenplatz` | Brunnenplatz | Urban | `urban:Feldstudie 1~reich` | 512 | Organisch | -14 / 39 / 14 |
| `urban-gasthaus` | Gasthaus zur Stadtlaterne | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 14 / 39 / -14 |
| `urban-giebelbaeckerei` | Giebelbäckerei | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 14 / 39 / -42 |
| `urban-speicher` | Güterspeicher mit Ladehof | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 42 / 39 / 14 |
| `urban-mietshaus` | Mietshaus am Boulevard | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -42 / 39 / 14 |
| `urban-kanalhaus` | Schmales Gassenhaus | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -14 / 39 / -42 |
| `urban-bibliothek` | Stadtbibliothek | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -42 / 39 / -14 |
| `urban-orangerie` | Städtische Orangerie | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -42 / 39 / -42 |
| `urban-gartenhof` | Städtischer Gartenhof | Urban | `urban:Feldstudie 1~reich` | 512 | Organisch | 14 / 39 / 14 |
| `urban-markthalle` | Überdachte Markthalle | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 42 / 39 / -14 |

## Ufer

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `breakwater-4` | Alter Wellenbrecher | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 152 / 32 / 48 |
| `drift-5` | Angespülte Spanten | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 33 / 34 / 39 |
| `regional-sturmwerften-lookout` | Ankerwacht bei schwerer See | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -164 / 43 / 66 |
| `shore-tower-7` | Feuerturm | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -208 / 33 / -33 |
| `shore-tower-4` | Fischfeuer | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | -348 / 35 / -6 |
| `regional-frostfjord-refuge` | Fjordküche im Windschatten | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | 64 / 48 / 92 |
| `drift-2` | Flutdepot | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 338 / 37 / -71 |
| `breakwater-5` | Flutmauer | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -99 / 33 / -100 |
| `shore-arch-7` | Gezeitenarkade | Aschelande | `aschelande:Feldstudie 1~reich` | 512 | Organisch | 188 / 32 / 10 |
| `shore-arch-3` | Gischtbogen | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 154 / 32 / -40 |
| `shore-pavilion-4` | Haltestelle am Flachwasser | Regenwald | `regenwald:Feldstudie 1~reich` | 512 | Organisch | -56 / 34 / -111 |
| `hamburger-rathaus` | Hamburger Rathaus | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 134 / 46 / -100 |
| `drift-6` | Holz im Strandgras | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | -44 / 35 / 115 |
| `shore-pavilion-9` | Hütte am Flüstersteg | Südsee | `suedsee:Hütte am Flüstersteg 165~reich` | 512 | Oval | -92 / 33 / 73 |
| `breakwater-8` | Kaimauer mit Treppe | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 156 / 32 / -48 |
| `regional-mondseen-waterfront` | Klanghof am Mondsee | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | -85 / 51 / 52 |
| `shore-arch-2` | Kleine Brandungsgalerie | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 92 / 34 / -99 |
| `shore-tower-5` | Kleine Lotsenwarte | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -165 / 36 / 7 |
| `shore-arch-5` | Klippenpforte | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | -119 / 32 / 79 |
| `regional-klippen-lookout` | Klippenwacht an der Brandung | Klippen | `klippen:Stadtreise 0~reich` | 768 | Oval | 83 / 33 / 206 |
| `regional-kreidebruch-arcade` | Kreidehändler-Ladearkade | Kreidebruch | `kreidebruch:Feldstudie 1~reich` | 1024 | Organisch | 24 / 42 / -245 |
| `shore-pavilion-5` | Küstenkloster | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | -87 / 35 / -28 |
| `shore-arch-8` | Küstentor | Gemäßigte Insel | `temperate:Feldstudie 1~reich` | 512 | Organisch | 32 / 34 / 59 |
| `shore-pavilion-6` | Leerer Fischstand | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -43 / 32 / -78 |
| `shore-tower-2` | Leuchtsäule | Steppe | `steppe:Feldstudie 0~reich` | 512 | Oval | 121 / 33 / -101 |
| `landmark-lotsenhaus` | Lotsenhaus und Küstenfeuer | Kreidebruch | `kreidebruch:Feldstudie 1~reich` | 1024 | Organisch | -14 / 47 / -180 |
| `breakwater-3` | Moosmole | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | 122 / 40 / -31 |
| `landmark-netzhalle` | Netzhalle mit Packhof | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 276 / 48 / -118 |
| `regional-flutgarten-terrace` | Oberer Flutgarten mit Säulendach | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | 94 / 43 / -54 |
| `regional-mediterran-terrace` | Olivenhang mit Presshaus | Mediterran | `mediterran:Feldstudie 1~reich` | 512 | Organisch | 26 / 43 / -78 |
| `regional-nordwerk-arcade` | Polarkai mit Vorratsstollen | Nordwerk | `nordwerk:Feldstudie 0~reich` | 512 | Oval | 88 / 34 / 77 |
| `shore-tower-1` | Pumpenhaus am Strand | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | 120 / 32 / 123 |
| `grauweite-quellgarten` | Quellgarten | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 61 / 56 / 95 |
| `shore-arch-1` | Salztor | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 61 / 32 / 108 |
| `shore-arch-6` | Säulen am Ufer | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | 33 / 34 / 116 |
| `shore-tower-8` | Signalstation | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | -128 / 34 / -43 |
| `regional-kronenfall-refuge` | Speicherhaus der alten Krone | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | 196 / 43 / -142 |
| `breakwater-1` | Steinschüttung am Watt | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -106 / 32 / -30 |
| `expedition-star-roof` | Sternendach der Steuerleute | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -94 / 38 / 103 |
| `shore-pavilion-1` | Strandlaube | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | 52 / 33 / 99 |
| `shore-tower-3` | Strandwacht | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | 160 / 32 / -62 |
| `drift-4` | Sturmgut | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | 37 / 32 / 102 |
| `expedition-storm-boatworks` | Sturmwerft mit Bootsschuppen | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 105 / 43 / -88 |
| `fjord-boatstead` | Teerholzwerft | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -215 / 35 / -255 |
| `regional-savanne-arcade` | Tränkepassage am Rotufer | Savanne | `savanne:Feldstudie 1~reich` | 512 | Organisch | 92 / 37 / -93 |
| `drift-1` | Treibholzfächer | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | 18 / 33 / -126 |
| `drift-8` | Treibholzring | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -60 / 32 / 50 |
| `shore-pavilion-8` | Uferpavillon | Aschelande | `aschelande:Feldstudie 0~reich` | 512 | Oval | -151 / 33 / -30 |
| `kronenfall-zollhaus` | Uferzollhaus Grauwehr | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -89 / 42 / 114 |
| `shore-pavilion-7` | Veranda über der Flut | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 91 / 32 / 96 |
| `drift-3` | Verlassene Fracht | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 211 / 35 / 82 |
| `breakwater-6` | Verstürzte Gezeitenmauer | Kristallhochland | `kristallhochland:Feldstudie 1~normal` | 768 | Organisch | -47 / 40 / 163 |
| `breakwater-7` | Wachterrasse | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 73 / 38 / -99 |
| `shore-pavilion-2` | Wartebank am Wasser | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | -75 / 33 / -102 |
| `regional-salzpfanne-arcade` | Weißes Tor am Salzweg | Salzpfanne | `salzpfanne:Feldstudie 1~reich` | 512 | Organisch | -164 / 36 / 40 |
| `shore-arch-4` | Wellenfenster | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | 18 / 32 / -118 |
| `shore-pavilion-3` | Windschutz am Strand | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 182 / 34 / 24 |
| `breakwater-2` | Zahnwall | Alpen | `alpen:Feldstudie 0~reich` | 512 | Oval | -174 / 39 / -44 |
| `drift-7` | Zerbrochenes Floß | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | 148 / 33 / 79 |
| `shore-tower-6` | Zinnenleuchte | Winterlande | `winterlande:Feldstudie 0~reich` | 512 | Oval | 51 / 33 / 142 |

## Flachwasser

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `stilt-house-4` | Binsenwarte | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -68 / 31 / -349 |
| `beacon-6` | Blinkbake | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | 94 / 31 / -184 |
| `regional-sporendelta-waterfront` | Delta-Schöpfsteg | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 59 / 31 / 134 |
| `stilt-house-8` | Fischerkolonie | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 175 / 31 / -4 |
| `beacon-3` | Flutlaterne | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -98 / 31 / 135 |
| `wreck-8` | Frachtsegler auf Grund | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 108 / 27 / -305 |
| `wreck-2` | Geborstene Schaluppe | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -232 / 27 / 178 |
| `wreck-7` | Geborstener Lotsenkahn | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -131 / 27 / -62 |
| `wreck-5` | Gekenterte Barkasse | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -291 / 27 / -136 |
| `wreck-1` | Gestrandeter Kutter | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 213 / 27 / -20 |
| `regional-frostfjord-waterfront` | Gletscherkai mit Bootsdach | Frostfjord | `frostfjord:Stadtreise 4~reich` | 768 | Oval | -155 / 31 / -247 |
| `beacon-8` | Grüne Fahrwassermarke | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 91 / 31 / -176 |
| `stilt-house-1` | Kescherhütte | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 203 / 31 / -4 |
| `regional-suedsee-waterfront` | Korallenpier mit Sonnenhalle | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -106 / 31 / -97 |
| `regional-kelpkueste-waterfront` | Küstenpfahlwacht der Taucher | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -311 / 31 / 190 |
| `landmark-lagoon-court` | Lagunenhof auf Pfählen | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -120 / 31 / -244 |
| `beacon-4` | Lotpfahl | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | 46 / 31 / 13 |
| `regional-leuchtmoor-waterfront` | Moorspur über den Flachwassern | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -102 / 31 / 169 |
| `beacon-7` | Mündungsfeuer | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -51 / 31 / -244 |
| `stilt-house-5` | Netztrocknerei | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | 26 / 31 / -276 |
| `regional-windklamm-waterfront` | Peerkai der Windklamm | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -224 / 31 / -329 |
| `regional-perlenlagune-waterfront` | Perlfischerhaus mit Ausguck | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | 60 / 31 / -146 |
| `stilt-house-3` | Pfahlhaus am Fährwasser | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -111 / 31 / 171 |
| `stilt-house-6` | Pfahlhäuschen mit Laube | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -185 / 31 / 114 |
| `regional-sumpf-waterfront` | Riedwacht | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -44 / 31 / -46 |
| `kelp-ray-house` | Rochenhaus am offenen Knoten | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -107 / 31 / -53 |
| `beacon-2` | Rote Untiefentonne | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -147 / 31 / -67 |
| `expedition-seed-shipyard` | Saatwerft am Keimkahn | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | 43 / 31 / 134 |
| `grauweite-salzhuette` | Salzhütte auf Pfählen | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | -187 / 31 / 9 |
| `regional-schlamm-waterfront` | Schlickwerft | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | 46 / 31 / 208 |
| `stilt-house-2` | Schwemmholzschuppen | Mediterran | `mediterran:Feldstudie 0~reich` | 512 | Oval | 42 / 31 / -212 |
| `stilt-house-7` | Seevogelstation | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 64 / 31 / 81 |
| `wreck-4` | Skelett eines Lastkahns | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -146 / 27 / -160 |
| `beacon-1` | Steinboje | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 219 / 60 / -71 |
| `regional-sturmwerften-waterfront` | Sturmwerft am Außenpier | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -183 / 31 / 120 |
| `wreck-6` | Sturmwrack | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -373 / 27 / -130 |
| `wreck-3` | Versunkener Küstensegler | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | 69 / 27 / -128 |
| `wave-organ-house` | Wellenorgel am Schiefen Atem | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 286 / 31 / 34 |
| `regional-mangroven-waterfront` | Wurzelkanal-Landungsplatz | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | 51 / 31 / -24 |
| `beacon-5` | Zwillingsfeuer | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -240 / 31 / -122 |

## Unter Wasser

| ID | Name | Biom | Seed | Kantenlänge | Küste | X / Y / Z |
| --- | --- | --- | --- | ---: | --- | --- |
| `drowned-berth-6` | Abgesackter Fischsteg | Südsee | `suedsee:Feldstudie 1~reich` | 512 | Organisch | -122 / 14 / 104 |
| `submerged-ruin-5` | Alter Quelltempel | Schlamm | `schlamm:Feldstudie 1~reich` | 512 | Organisch | 189 / 20 / 75 |
| `drowned-berth-2` | Alter Reusenplatz | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 201 / 13 / 230 |
| `reef-arcade-3` | Alter Steingang | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -104 / 13 / -340 |
| `reef-5` | Anemonenkranz | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 91 / 19 / 235 |
| `drowned-berth-8` | Aufgegebenes Hafenbecken | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -86 / 15 / -150 |
| `reef-arcade-6` | Blaue Bogengalerie | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | -94 / 13 / 181 |
| `sunken-sanctuary-3` | Blaue Glyphenhalle | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -157 / 13 / 62 |
| `regional-kelpkueste-reef` | Bogengang im Tangwald | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | -247 / 13 / 313 |
| `reef-arcade-1` | Durchschwimmbares Rifftor | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -159 / 13 / -227 |
| `reef-1` | Fächerkorallenbank | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -194 / 24 / 8 |
| `reef-7` | Feuerkorallenkamm | Vulkan | `vulkan:Feldstudie 0~reich` | 512 | Oval | -129 / 16 / -105 |
| `reef-arcade-8` | Halle der Strömung | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -90 / 14 / 188 |
| `drowned-berth-4` | Holzreste am Salzgrund | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | 194 / 13 / -82 |
| `submerged-ruin-6` | Keramik am Grund | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -256 / 20 / -160 |
| `sunken-sanctuary-2` | Mondaltar | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 387 / 13 / -65 |
| `reef-4` | Mondkorallenbogen | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | 11 / 22 / -104 |
| `reef-arcade-2` | Muschelbogen | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | 66 / 21 / 107 |
| `reef-3` | Perlenriff | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | -209 / 20 / -203 |
| `drowned-berth-1` | Pfahlfeld | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -90 / 16 / 79 |
| `reef-arcade-7` | Pfeiler der Tiefsee | Nebelwald | `nebelwald:Feldstudie 0~reich` | 1024 | Oval | 348 / 17 / -135 |
| `reef-2` | Purpurgarten | Birkenhain | `birkenhain:Feldstudie 0~reich` | 1024 | Oval | 363 / 13 / -144 |
| `reef-arcade-5` | Quellarkade | Tangwälder | `kelpkueste:Feldstudie 1~reich` | 1024 | Organisch | 135 / 14 / -351 |
| `sunken-sanctuary-1` | Quellheiligtum | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | -146 / 13 / 144 |
| `drowned-berth-7` | Reste eines Lotsenpiers | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -61 / 15 / -191 |
| `regional-flutgarten-reef` | Riffgarten der drei Durchgänge | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | 131 / 13 / 100 |
| `regional-suedsee-reef` | Riffhof der Muschelsammler | Südsee | `suedsee:Feldstudie 0~reich` | 512 | Oval | -46 / 13 / -159 |
| `submerged-ruin-2` | Säulen unter Wasser | Tafelkrone | `tafelkrone:Feldstudie 1~reich` | 512 | Organisch | -114 / 14 / -201 |
| `submerged-ruin-4` | Schlicktor | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -72 / 16 / 103 |
| `sunken-sanctuary-8` | Schrein im Tang | Tangwälder | `kelpkueste:Feldstudie 1~normal` | 768 | Organisch | 284 / 13 / -96 |
| `sunken-sanctuary-7` | Seesternhof | Smaragdtal | `smaragdtal:Feldstudie 0~reich` | 512 | Oval | -31 / 13 / -210 |
| `drowned-berth-5` | Steg am Tiefenrand | Sumpf | `sumpf:Feldstudie 1~reich` | 512 | Organisch | -78 / 17 / -174 |
| `reef-6` | Sternkorallenfeld | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -183 / 22 / -37 |
| `reef-8` | Tiefenblüte | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | 162 / 21 / -96 |
| `reef-arcade-4` | Tor am Tangwald | Sonnengeoden | `sonnengeoden:Feldstudie 1~reich` | 512 | Organisch | -200 / 16 / 63 |
| `sunken-sanctuary-5` | Tor der Perlen | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | 298 / 13 / 150 |
| `submerged-ruin-7` | Überfluteter Innenhof | Kronenfall | `kronenfall:Stadtreise 1~reich` | 768 | Oval | -147 / 15 / 265 |
| `submerged-ruin-3` | Überfluteter Opferstein | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -206 / 13 / 61 |
| `landmark-reef-gallery` | Versunkene Arkadengalerie | Sturmwerften | `sturmwerften:Stadtreise 2~reich` | 768 | Oval | -296 / 22 / -72 |
| `regional-mangroven-reef` | Versunkene Gezeitenschwelle | Mangroven | `mangroven:Feldstudie 1~reich` | 512 | Organisch | -122 / 13 / 7 |
| `regional-leuchtmoor-reef` | Versunkene Schilfhalle | Leuchtmoor | `leuchtmoor:Feldstudie 0~reich` | 512 | Oval | -191 / 13 / 22 |
| `submerged-ruin-8` | Versunkene Treppenkammer | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -77 / 15 / -117 |
| `drowned-berth-3` | Versunkener Fähranleger | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -276 / 13 / -322 |
| `regional-perlenlagune-reef` | Versunkener Hof der Perlfischer | Perlenlagune | `perlenlagune:Feldstudie 0~reich` | 512 | Oval | 81 / 13 / -157 |
| `regional-mondseen-reef` | Versunkener Hof des Mondspiegels | Mondseen | `mondseen:Feldstudie 0~reich` | 512 | Oval | -92 / 40 / -45 |
| `fjord-drowned-mooring` | Versunkener Kettenkai | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -324 / 22 / -178 |
| `expedition-pearl-court` | Versunkener Perlenhof | Flutgärten | `flutgarten:Feldstudie 0~reich` | 512 | Oval | -61 / 14 / 186 |
| `submerged-ruin-1` | Versunkener Wandelgang | Urban | `urban:Stadtreise 0~reich` | 768 | Oval | 199 / 21 / -52 |
| `grauweite-wellenhof` | Versunkener Wellenhof | Grauweite | `grauweite:Feldstudie 0~reich` | 512 | Oval | 164 / 13 / 138 |
| `sunken-sanctuary-4` | Versunkenes Badehaus | Windklamm | `windklamm:Feldstudie 0~reich` | 1024 | Oval | -392 / 13 / -101 |
| `sunken-sanctuary-6` | Wassergärten | Sporendelta | `sporendelta:Feldstudie 0~reich` | 512 | Oval | -17 / 17 / -135 |
