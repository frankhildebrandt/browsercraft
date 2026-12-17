# Prefab-Toolkit für Gebäude und Übergänge

Alle Bauteile lassen sich über `PrefabBuilder.place` versetzen und in Vierteldrehungen ausrichten. Ein Hof, eine Villa und eine Gruft können denselben Bauplan für ein Wandfeld verwenden und dennoch schon von der Straße aus unterschiedlich aussehen. Die fünf Bildtafeln zeigen isolierte Bauteile mit Spielmesh und prozeduralen Spieltexturen. Jede Variante ist mit ihrem Materialschlüssel oder ihrer Bauteilfunktion beschriftet.

**Erweiterung:** Die [Stadtbauteile und Einrichtung](prefab-stadtbauteile.md) ergänzen die Grundauswahl um Lodgeschalen, Zitadellenteile, weitere Wand- und Bodenmuster sowie einzeln platzierbare Möbel.

## Dachkatalog

![18 gerenderte Dächer mit Materialschlüssel, von Reet und Ziegel bis zu Spitzhelm, Glasdach und Nekropolenfirst](szenenbilder/prefab-toolkit/daecher.png)

| Gebäude oder Einsatz | Bauteil | Silhouette und Konstruktion |
|---|---|---|
| Bauernhof, Werkstatt, Berghütte | `houseRoof` | Sattel (`gable`) oder Pult (`shed`) mit gerichteten Dachkeilen. Die Steigung nimmt zur Krone hin ab. Ein vierfach facettierter Rundfirst schließt beide Seiten. |
| Lehmhaus, Stadtterrasse | `houseRoof` mit `parapet` | Flache Dachmitte und umlaufende Attika mit gerundeter Abdeckung. |
| Halle, Observatorium | `domeRoof` | Hohle, gestufte Kuppel mit frei wählbarer Höhe, Radius und Material für die Kreuzrippen. |
| Kapelle, Turm | `gothicSpire` | Schlanker Schieferhelm mit vier steilen Flächen, diagonal geschnittenen Ecksteinen und Spitze. |
| Schatzkammer, Wehrturm | `citadelRoof` | Tiefe kupfergrüne Dachmitte, Zinnen und vier kleine gotische Eckhelme. Die Helme sitzen innerhalb der Dachkante. |
| Grablege, Nekropole | `ossuaryRoof` | Helle Marmorrippen gliedern die Schieferflächen in vier Blöcke breite Joche. Am First unterbrechen violette Schlusssteine die Rundung. |
| Wintergarten, Orangerie | `glassRoof` | Durchsichtige horizontale Dachscheiben im Kupferrahmen, verglaste Höhenversätze und gerundete Firstabdeckung. |

Für `houseRoof` stehen 13 Deckungen bereit. `thatch` und `cedar` passen zu ländlichen Bauten, `tile`, `slate` und `fieldstone` zu gemauerten Häusern. `earth` ergibt eine warme Lehmfläche. `iron`, `copper` und `patina` unterscheiden verzinntes Blech, blankes und oxidiertes Kupfer. `hide`, `canvas`, `marble` und `arcane` decken Zeltbau, Palast und Magierturm ab. Kornspeicher, Villenbad, Villengarten, Schatzkammer von Kronenfall und Mausoleum am Fahlstrom sind Beispiele im Spiel.

## Wandkatalog und regionale Kombinationen

![14 gerenderte Außen- und Innenwandfelder mit Materialschlüssel, Sockel, Abschluss und Beispielen für Reparatur und Verwitterung](szenenbilder/prefab-toolkit/waende.png)

| Regionales Beispiel | Was die Quelle belegt | Umsetzung im Toolkit |
|---|---|---|
| Deutschland, Nordheide | Fachwerkhaus mit Reetdach am Kiekeberg. [Freilichtmuseum am Kiekeberg](https://www.kiekeberg-museum.de/de/vermietung/heiraten-am-kiekeberg) | `fachwerk` mit `braced` und `thatch` als Satteldach. Dunkles Tragwerk, helle Gefache, roter Sockel. Der vorhandene Ballenblock deutet gebündelte Halme an. |
| England, East Anglia und Cotswolds | Feuersteinfassaden, teils mit hellen Werksteinbändern, sowie regionaler Kalkstein für Mauern und Dachplatten. [Historic England · Vernacular Houses](https://historicengland.org.uk/images-books/publications/dlsg-vernacular-houses/heag102-domestic1-vernacular-houses-lsg) | `flint` mit `banded` für ein kontrastreiches Straßenhaus. `limestone` mit `fieldstone` für einen ruhigeren Hof aus Stein. |
| USA, historischer Südwesten | Adobe-Wände tragen flache Erddächer auf Holzbalken. Niedrige Brüstungen säumen die Dachfläche. [National Park Service · Historic Adobe Buildings](https://www.nps.gov/orgs/1739/upload/preservation-brief-05-adobe.pdf) | `adobe` mit `earth` und `parapet`; rote Reparaturfelder vor ockerfarbenem Lehm. |
| Schweiz, Sachseln | Das Wohnhaus kombiniert gemauertes Kellergeschoss, Blockbau und flach geneigtes, beschwertes Schindeldach. [Freilichtmuseum Ballenberg · Haus 711](https://ballenberg.ch/de/guide/gelaendekammern/zentralschweiz/711/) | `blockhouse` mit `banded`, Granitsockel und `cedar` bei geringer Steigung, z. B. 0,4. |
| Neuseeland, Mangawhai | Das Cottage in der Moir Street trägt eine Holzverschalung und ein Wellblechdach. [Heritage New Zealand · Cottage 2587](https://www.heritage.org.nz/list-details/2587/Cottage) | `weatherboard` mit `banded` und `iron`. Die farblich abgesetzten Brettlagen und die Zinnplatten übersetzen die Vorlage ins vorhandene Blockraster. |

`wallPanel` baut entlang der lokalen X-Achse. `plain` zeigt die Füllung zwischen Sockel und Gesims, `framed` setzt Ständer, `braced` zusätzliche Diagonalstreben und `banded` horizontale Lagen. Bei `weathered` brechen einzelne Stellen in der Füllung auf. `patched` setzt zusammenhängende Reparaturfelder nahe dem Sockel. Alle drei Zustände, einschließlich `kept`, erhalten die geschlossene Wand. Türen und Fenster kann der aufrufende Bauplan anschließend an seinen eigenen Achsen öffnen.

Für Innenräume eignen sich `wainscot` als Holzvertäfelung, `bath` als keramischer Fliesenspiegel, `woven` als leichte Raumteilung, `painted` als bemalte Bretterwand und `palace` als Marmorwand mit Fries. `warehouse`, `clinker` und `crypt` funktionieren beidseitig als unverkleidete Werkstatt-, Lager- und Gruftwände.

## Böden, Treppen und Brücken

| Bauteil | Auswahl | Anschluss |
|---|---|---|
| `floorPanel` | Bauernparkett, Werkstein, Lärche, Hafendielen, Terrakotta, Badfliesen, Gezeitenmosaik, Palastmarmor, Runenpflaster, Basalt, Mangrovenparkett und Terrazzo. Rahmen, Schachbrett und Streifen über `border`, `checks`, `stripes`. | Ursprung an der kleinsten X/Z-Ecke, Belag auf Y = 0. |
| `stairFlight` | `timber`, `harbor`, `grove`, `citadel`, `desert`, `vault`, `marble`. Passende Treppenblöcke über gefülltem Unterbau. | Vom unteren Podest bei Z = 0 steigt der Lauf nach −Z. Der Aufruf räumt den Kopfraum über den Stufen frei. |
| `beamBridge` | Dieselben sieben Familien mit abgestimmter Fahrbahn, Pfeilern und Brüstung. | Das Deck beginnt bei Z = 0 und läuft nach +Z. Die lichte Breite liegt zwischen den Geländern. Pfeiler reichen bis zum Gelände. |

### Bodenbeläge

Jedes Materialpaar ist als Feld von 7 × 7 Blöcken in allen drei Verlegemustern zu sehen. Randfries, Schachbrett und Streifen entsprechen den Optionen `border`, `checks` und `stripes`.

![Zwölf Bodenbeläge, jeweils als Randfries, Schachbrett und Streifen gerendert](szenenbilder/prefab-toolkit/boeden.png)

### Treppen

Alle sieben Läufe sind vier Blöcke breit und überwinden fünf Höhenstufen. Die Seitenansicht zeigt den Unterbau unter den Trittflächen.

![Sieben Treppenläufe mit ihren Materialschlüsseln und sichtbarem Unterbau](szenenbilder/prefab-toolkit/treppen.png)

### Brücken

Die elf Blöcke langen Stege haben drei Blöcke lichte Breite. Die seitliche Ansicht zeigt Deckbelag, Geländer und Pfeiler. Für einen passenden Treppenanschluss lässt sich derselbe Materialschlüssel verwenden.

![Sieben Brücken mit Holz-, Metall- und Steinbrüstungen sowie sichtbaren Stützen](szenenbilder/prefab-toolkit/bruecken.png)

## Ein Bauteil platzieren

```ts
import { beamBridge, floorPanel, houseRoof, stairFlight, wallPanel } from '../parts/toolkit'

// A five-block facade, centred on the north edge of the floor.
p.place(floorPanel, [-2, 0, -3], { width: 5, length: 7, finish: 'farmhouse' })
p.place(wallPanel, [0, 1, -3], {
  halfSpan: 2, height: 4, finish: 'fachwerk', pattern: 'braced', condition: 'patched',
})
p.place(houseRoof, [0, 5, 0], {
  halfWidth: 2, halfLength: 3, form: 'gable', covering: 'thatch', slope: .8,
})

// The bridge and stair share a three-block landing.
p.place(beamBridge, [-1, 0, 7], { width: 3, length: 8, finish: 'harbor' })
p.place(stairFlight, [-1, 0, 7], { width: 3, rise: 3, finish: 'harbor' })
```

## Vom Prefab-Katalog zum Baukasten

Der Wegbauernhof lieferte das Wandfeld mit Eckständern und austauschbarer Füllung. Die Terrassenvilla lieferte die richtungsabhängigen Treppen und den freien Kopfraum. Aus dem Sporenpfahlwerk stammen das durchgehende Deck und die bis zum Gelände reichenden Stützen. Die vorhandene Rippenkuppel bleibt über denselben Import verfügbar. Türen, Truhen, NPC-Arbeitsplätze und Zugänge gehören weiterhin zum jeweiligen Gebäudeplan.

Für die Fantasy-Bauten dienten die im Projekt belegten Spielreferenzen als Gestaltungsaufgaben. Die schwebende Nekropole aus WoW Classic gab den Anlass für eine aus der Ferne erkennbare Grablege. Browsercraft verwendet dafür helle Querrippen, dunkle Grabsteine, violette Firstakzente und die Materialfamilie `vault` für Treppen und Brücken. [Blizzard · Naxxramas](https://worldofwarcraft.blizzard.com/en-us/news/23572632/wow-classic-naxxramas-est-disponible)

Final Fantasy XIV führt austauschbare Wohnhausdächer aus Holz, Stein und Verbundmaterial. Im Toolkit lässt sich entsprechend dieselbe Grundform etwa mit Zeder oder Marmor decken. Die bereits dokumentierten Schichtungen aus Guild Wars 2 und AION regten Gesimsbänder und gestaffelte Turmabschlüsse an. Das maritime Vorbild Sea of Thieves floss in geteerte Hafendielen mit Kupfergeländer ein, die Lesbarkeit der Silhouette aus Dota 2 in die Trennung von niedrigem Hofdach, Spitzhelm und viergetürmter Zitadelle. Diese Übertragungen sind eigene Entwurfsentscheidungen. [Square Enix · Housing-Katalog](https://fr.finalfantasyxiv.com/lodestone/topics/detail/03843d6bf7ba69adc37d7955ff7af43f3c43828a) · [Spielreferenzen und Herkunft](CLEAN_ROOM.md)

## Sitzgruppen und bewohnte Räume

`diningSet` setzt einen Tisch mit einem Sitz auf der lokalen positiven X-Seite. Mit `paired: true` kommt ein zweiter Sitz gegenüber hinzu. Über die Drehung von `place` lässt sich die Gruppe an der Wand ausrichten. Lesesaal, Lotsenstube, Gartenpavillon und Terrassenherberge nutzen dieselbe Anordnung. Die Trennwand der Teerholzwerft verwendet den Durchlass von `partition`; Tor und Beschlag setzt die Werft passend zur Raumseite.

Die 19 regionalen Hütten haben einen gemeinsamen [Raumplan](../src/world/prefabs/island/parts/regional/room.ts). Das Bett steht am Seitenfenster, der Esstisch quer zum Mittelgang. Eine schmale Hütte erhält einen Sitz, eine breite zwei. Im Werkraum steht eine Waage auf der Arbeitsplatte. Im Vorratsraum nehmen Kisten ihren Platz ein. Der mittlere Gang verbindet Tür und Arbeitsbereich. Die Aufnahme zeigt die Lärchenjochhütte auf `alpen:Fundfahrt 0~reich`.

![Bett am Seitenfenster, Bücherbord und Werkbank mit Waage in der Lärchenjochhütte](szenenbilder/prefab-toolkit/laerchenjochhuette.png)

Die Ansicht lässt sich mit `npm run scene -- biom-fundorte --set biom=alpen --set bau=regional-alpen-refuge --set seed=0 --view wohnraum` erzeugen.

Für Geschirr, Krüge und Laternen zählt die Oberkante der tatsächlichen Auflage. Bei einem Wandbord unter einem Gegenstand liegt die Brettplatte deshalb in der oberen Hälfte ihrer Zelle (`Slab.Upper`). Der [Möbeltest](../tests/prefab-furniture.test.ts) prüft dafür die Geometrie im fertigen Bau. Truhendeckel und das Feld vor der Truhe bleiben frei.

| Hospiz zur letzten Schale | Polarlicht-Weberei |
| --- | --- |
| ![Gedecke auf einem Wandbord über der steinernen Küchenzeile](szenenbilder/prefab-toolkit/pilgerkueche.webp)<br>`letzte-schale --set seed=130 --view kueche` | ![Papierlaterne auf dem Bücherregal links vom Webstuhl](szenenbilder/prefab-toolkit/webstube.webp)<br>`polarlicht-weberei --set fahrt=0 --view webstube` |

## Regionale Bauformen

106 der 112 regionalen Entwürfe verwenden die [gemeinsamen Bauteile](../src/world/prefabs/island/parts/regional). Der Bauplan legt die ortstypische Form und Nutzung fest. Der Seed bestimmt zum Beispiel, auf welcher Seite der Balkon vorspringt, wie viele Züge der Ofen hat oder wie steil das Dach ausfällt. Die Hütten haben Giebel-, Doppelgiebel-, Pult-, Tonnen- oder Walmdächer. [Dach und Giebel](../src/world/prefabs/island/parts/regional/roof.ts) verwenden für jeden Abschnitt dieselbe Höhe. So sitzt auch der Schornstein bei jeder Dachneigung auf dem Dach.

Beim [Hangfundament](../src/world/prefabs/island/parts/hillside-footing.ts) trägt die innere Mauer den Fußboden. Wo das Gelände mindestens sechs Blöcke unter dem Boden liegt, entstehen außen Nischen zwischen Pfeilern. Die Pfeiler an beiden Enden bleiben auch bei ungerader Wandlänge stehen. Die [Kleine Almhütte](szenenbilder/almhuette/3/huette.webp) zeigt die Talseite an einem Treppenweg.

Die folgenden Aufnahmen stammen aus Generator 94. Für die ersten fünf Beispiele wählt `npm run scene -- biom-fundorte --set biom=windklamm --set bau=regional-windklamm-waterfront --set seed=0` mit dem jeweiligen Biom und der angegebenen ID die passende Insel. Die Inseln sind oval und messen 768 × 768 Blöcke. Der Muschelbogen gehört zu den allgemeinen Tauchplätzen.

| An Land | Am und im Wasser |
| --- | --- |
| ![Kupfergedeckter Brennofen mit seitlichem Schlot und den Treppen zum Nachbarhof](szenenbilder/prefab-toolkit/kupferwerk.webp)<br>**Kupferwerk am Grünen Tor** · `regional-kupferarkaden-kiln` | ![Am Ende des Krans hängt die Fracht über dem Wasser, weitere Kisten stehen auf dem Deck](szenenbilder/prefab-toolkit/peerkai.webp)<br>**Peerkai der Windklamm** · `regional-windklamm-waterfront` |
| ![Pflanzreihen und Ahornbaum vor dem überdachten Obstlager](szenenbilder/prefab-toolkit/ahornobstgarten.webp)<br>**Ahornobstgarten** · `regional-herbstwald-terrace` | ![Überdachte Aussichtsplattform über einer hölzernen Wachstube am Uferweg](szenenbilder/prefab-toolkit/ankerwacht.webp)<br>**Ankerwacht bei schwerer See** · `regional-sturmwerften-lookout` |
| ![Gepolsterte Sitze unter der Hängelaterne und Bücherregal vor dem Fensterband](szenenbilder/prefab-toolkit/quarzgrathaus.webp)<br>**Quarzgrathaus** · `regional-kristallhochland-refuge` · `--view wohnraum` | ![Muscheln auf dem hellen Fries über einem gefluteten Durchgang im Basalt](szenenbilder/prefab-toolkit/muschelbogen.webp)<br>**Muschelbogen** · `npm run scene -- muschelbogen --set variante=0 --view bogen` |

## Ortsgeschichte

Jedes Design enthält unter `lore.stories` die Erzählungen zu genau diesem Ort. Schreibe einen kurzen, eigenständig verständlichen Text pro Listeneintrag. Auch unbewohnte Bauwerke zeigen ihre Geschichte in der Ortschronik auf der Inselkarte. Soll das Bauwerk ein Schauplatz einer Questreihe sein, trage seine Design-ID in das [Questverzeichnis des Bioms](inselwelt.md#eine-biomgeschichte-weiterschreiben) ein.
