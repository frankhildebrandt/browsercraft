# Inselwelt

Eine eigenständige Voxel-Sandbox für den Desktopbrowser. Erkunde eine generierte Insel, trage Gelände ab und baue mit echten, kollidierbaren Blöcken. Im Adminmenü stehen 26 quadratische und rechteckige Inselmaße bis 10.000 × 10.000 Blöcke zur Auswahl. Die Maße geben zuerst die Ost-West- und dann die Nord-Süd-Ausdehnung an. Neue und entdeckte Inseln können per Seed eines der 20 regionalen Formate erhalten. Die Bauhöhe reicht von Y=−300 bis Y=1023. Strände gehen in einen Meeresboden über, der auf offener See bis zum Grundgestein bei Y=−300 abfällt. Mit **Q** tauchst du ab. Innerhalb der Baufläche kannst du auf dem Meeresboden bauen.

Im [Verzeichnis aller 503 Fundorte](prefab-katalog.md) findest du zu jedem Entwurf einen geprüften Seed, die Inselmaße und Koordinaten für Generator 94 und 95. Die [Feldstudie](prefab-katalog.md#feldstudie) zeigt 14 davon in ihrer Umgebung. Bei älteren Bildserien mit eigener Versionsangabe gilt der jeweilige Aufnahmestand.

## Einhörner der Inseln

Wenn du dich einem grasenden Einhorn zu Fuß näherst, hebt es den Kopf und schaut zu dir. Bei freier Sicht kann es dich auf bis zu 14 Meter bemerken. Liegt zwischen euch eine offene Weide, trabt es auf dich zu, fällt in den Schritt und hält etwa drei Meter Abstand. Auf einer schmalen Felsterrasse kann es am Rand stehen bleiben und dir mit dem Kopf folgen.

Bleibst du eine Weile stehen, lässt seine Neugier nach. Es grast wieder, schaut sich um und wechselt zwischen Schritt und Trab auf dem Weg zum nächsten Platz. Auf langen, offenen Weiden fällt es gelegentlich in einen kurzen Galopp. Im Mehrspieler sehen alle dieselbe Begegnung. Richtest du das Fadenkreuz aus der Nähe auf das Tier, erscheint sein Artname neben dem Inselnamen.

| Art | Wo du sie findest | Woran du sie erkennst |
|---|---|---|
| **Alpeneinhorn** | Auf Bergwiesen und Schneeterrassen, etwa in den Alpen oder am Reifgrat | Blaugrauer Apfelschimmel mit hellem Haar über den Hufen. Zwischen den Mähnensträhnen sitzen Edelweißsterne, über der Stirn ein kantiges Eishorn. |
| **Steppeneinhorn** | Auf trockenen Ebenen der Steppe, Savanne und Grauweite | Dunkle Schulterstreifen und eine kurze Stehmähne heben sich vom ockerfarbenen Fell ab. An der Mähne hängen Türkisperlen, das kupferfarbene Horn ist leicht geschwungen. |
| **Grasslandeinhorn** | Auf offenen Wiesen, etwa auf gemäßigten Inseln, in der Hafermark und auf den Donnerweiden | Große cremefarbene Flecken auf kastanienbraunem Fell. Wiesenblüten schmücken die lange, goldgesträhnte Mähne. Das Horn ist honigfarben. |
| **Waldeinhorn** | Auf Lichtungen, etwa im Birkenhain, Herbstwald und Nebelwald | Helle Farnwedel zeichnen sich auf den moosbraunen Flanken ab. Die Mähne trägt kupferfarbene Samenkapseln, das Horn schimmert patinagrün. |
| **Gipfeleinhorn** | Auf ebenen Absätzen nahe hoher Gipfel, etwa auf der Tafelkrone und in den Alpen | Über das schiefergraue Fell zieht sich eine goldene Zackenlinie wie ein Berggrat. Bergkristalle sitzen in der kurzen Kupfermähne. Das kantige Rauchquarzhorn krümmt sich nach hinten und endet in einer bernsteinfarbenen Spitze. |
| **Schneeeinhorn** | Auf Schneefeldern in den Winterlanden und am Frostfjord, auch auf verschneiten Terrassen am Reifgrat | Eisblaue Schneesterne liegen auf dem elfenbeinfarbenen Winterfell. Unter der langen weißlilafarbenen Mähne hängen kobaltblaue Glastropfen. Das schlanke Horn schimmert perlmuttblau. |

Für die sechs abgebildeten Weiden wähle **Oval, 256 × 256** und den Seed unter dem jeweiligen Bild. Die Koordinaten geben den Anfang der Weide als X / Y / Z an. [Prüfszene mit wählbarer Einhornart](../scenes/einhoerner.ts)

| Alpeneinhorn | Steppeneinhorn |
|---|---|
| ![Blaugraues Alpeneinhorn mit Edelweiß auf einer Bergwiese](szenenbilder/einhoerner/alpine.webp) | ![Steppeneinhorn mit dunklen Schulterstreifen und türkisen Mähnenperlen im Trab](szenenbilder/einhoerner/steppe.webp) |
| `alpen:Einhornweide~wild` · −38,5 / 80 / 3,5 | `steppe:Einhornweide~wild` · 2,5 / 37 / −4,5 |

| Grasslandeinhorn | Waldeinhorn |
|---|---|
| ![Kastanienbraun geschecktes Grasslandeinhorn mit Wiesenblüten über dem Meer](szenenbilder/einhoerner/grassland.webp) | ![Waldeinhorn mit Farnzeichnung beim Grasen zwischen Birken](szenenbilder/einhoerner/woodland.webp) |
| `temperate:Einhornweide~wild` · 28,5 / 35 / 20,5 | `birkenhain:Einhornweide~wild` · −12,5 / 55 / 24,5 |

| Gipfeleinhorn | Schneeeinhorn |
|---|---|
| ![Gipfeleinhorn mit goldener Gratzeichnung und kantigem Horn auf der Tafelkrone](szenenbilder/einhoerner/summit.webp) | ![Schneeeinhorn mit eisblauen Schneesternen und dichter Wintermähne in den Winterlanden](szenenbilder/einhoerner/snow.webp) |
| `tafelkrone:Einhornweide~wild` · 26,5 / 122 / −26,5 | `winterlande:Einhornweide~wild` · −20,5 / 42 / −6,5 |

Wenn du einen Galopp beobachten möchtest, findest du eine lange Grasslandweide auf **Oval, 512 × 512**, Seed `hafermark:Einhornweide~wild`, bei **45,5 / 43 / 75,5**. Aus mehr als 14 Metern Entfernung kannst du zusehen, wie das Einhorn seine Runden dreht.

## Wildtiere, Mobs und Bosse

Neben den Einhörnern leben auf jeder Insel **Mobs**, mit denen Figuren im Sammelmodus kämpfen. Wie Klassen, Fähigkeiten und Kämpfe funktionieren, steht im [Spielhandbuch](spielhandbuch.md#klassen-und-kämpfe).

**Lager.** Seed und Gelände legen fest, wo Mobs leben. Die Insel ist in Felder von 32 × 32 Blöcken geteilt. In den meisten Feldern liegt ein Lager mit ein bis vier Mobs einer Art, nie im Meer, an Gebäuden oder näher als 46 Blöcke am Bootssteg. Bis 110 Blöcke vom Steg leben nur Arten, die Vorbeigehende in Ruhe lassen. Je weiter ein Lager vom Steg entfernt ist, desto höher die Stufe seiner Mobs. Weiter draußen ist etwa jedes zehnte Lager das eines Elitetiers. Ein Lager füllt sich, sobald ein Spieler auf 64 Blöcke herankommt. Besiegte Mobs kehren nach 45 Sekunden bis vier Minuten zurück, Bosse nach zehn Minuten.

**Reviere der Bosse.** Jedes Gebiet von 512 × 512 Blöcken mit genug Land hat einen Boss. Sein Revier liegt auf ebenem Grund mindestens 100 Blöcke vom Steg entfernt, bevorzugt weit draußen und hoch gelegen. Gewöhnliche Lager halten Abstand zu Bossrevieren.

**Bewohner.** Bewohner geben Jagdaufträge für die Arten, die im Umkreis von 220 Blöcken um sie leben. Der Hafenmeister kennt den nächsten Boss im Umkreis von 640 Blöcken.

| Landschaft | Biome, zum Beispiel | Gewöhnliche Arten | Elite | Boss |
|---|---|---|---|---|
| Wald | Birkenhain, Herbstwald, Nadelwald, Regenwald | Moosling, Borstenkeiler, Dämmerwolf, Tauschleim | Moorschrat | Urkeiler |
| Wiese | gemäßigt, Hafermark, Donnerweiden, Mediterran | Moosling, Tauschleim, Borstenkeiler, Dornkäfer, Dämmerwolf | Moorschrat | Urkeiler |
| Steppe | Steppe, Savanne, Wüste, Kupfercanyon | Dornkäfer, Geröllwicht, Borstenkeiler | Riffknacker | Gipfelkoloss |
| Gebirge | Alpen, Königsgipfel, Tafelkrone, Klippen | Geröllwicht, Dämmerwolf, Dornkäfer, Borstenkeiler | Frostpranke | Gipfelkoloss |
| Frost | Winterlande, Frostfjord, Reifgrat, Nordwerk | Reifwolf, Irrlicht, Geröllwicht, Moosling | Frostpranke | Reifkoloss |
| Moor | Sumpf, Leuchtmoor, Sporendelta, Mangroven | Tauschleim, Moosling, Irrlicht, Gezeitenkrabbe, Dämmerwolf | Moorschrat | Urkeiler |
| Küste | Südsee, Kelpküste, Perlenlagune, Sturmwerften | Gezeitenkrabbe, Tauschleim, Dornkäfer, Geröllwicht | Riffknacker | Riffkönigin |
| Glut | Vulkan, Aschelande | Glutling, Geröllwicht, Dornkäfer, Irrlicht | Schlackenschrat | Glutherz |
| Ruinen | Urban, Nebelkrone, Kupferarkaden | Irrlicht, Geröllwicht, Dämmerwolf, Dornkäfer | Schlackenschrat | Gipfelkoloss |

| Art | Größe und Rang | Verhalten | Besonderheiten |
|---|---|---|---|
| **Moosling** | winzig | flieht | Ein hüpfender Moosball. |
| **Tauschleim** | klein | wehrt sich | Steckt Wucht weg, verträgt keinen Frost. |
| **Borstenkeiler** | mittelgroß | wehrt sich, ruft die Rotte | Nimmt aus der Distanz Anlauf und wirft dich zurück. |
| **Dämmerwolf** | mittelgroß | greift an, jagt im Rudel | Reißbiss lässt bluten. Flieht, wenn er fast besiegt ist. |
| **Reifwolf** | mittelgroß | greift an, jagt im Rudel | Unempfindlich gegen Frost, anfällig für Feuer. |
| **Dornkäfer** | klein | wehrt sich, hält Abstand | Verschießt Stacheln. Klinge und Stich gleiten ab, Wucht knackt ihn. |
| **Gezeitenkrabbe** | klein | wehrt sich | Zieht sich verletzt in die Panzerhaltung zurück. Anfällig für Sturm. |
| **Geröllwicht** | klein | greift an, kommt zu mehreren | Wirft Steine. Klinge und Stich prallen ab. |
| **Glutling** | klein, schwebt | greift an, hält Abstand | Spuckt Glut, die nachbrennt. Frost löscht ihn. |
| **Irrlicht** | klein, schwebt | wehrt sich, hält Abstand | Schlägt Funken. Unempfindlich gegen Sturm, anfällig für Ley. |
| **Moorschrat** | groß, Elite | greift an | Holt mit der Keule zum Erdstoß aus und wirft Sporenwolken. |
| **Frostpranke** | groß, Elite | greift an | Frostatem verlangsamt, Krallen reißen Wunden. |
| **Riffknacker** | groß, Elite | greift an | Fast undurchdringlicher Panzer, Panzerhaltung und Erdstoß. |
| **Schlackenschrat** | groß, Elite | greift an | Glutausbruch rund um sich. |
| **Urkeiler** | riesig, Boss Stufe 8 | greift an | Ruft bei 70 % zwei Borstenkeiler, stampft mit Erdstößen, gerät bei 30 % in Raserei. |
| **Riffkönigin** | riesig, Boss Stufe 8 | greift an | Brandungswellen auf zufällige Kämpfer, ruft drei Gezeitenkrabben. |
| **Gipfelkoloss** | kolossal, Boss Stufe 10 | greift an | Wirft Felsbrocken, die betäuben, ruft Geröllwichte, am Ende Bergsturz mit großem Kreis. |
| **Reifkoloss** | kolossal, Boss Stufe 10 | greift an | Eissplitter auf zufällige Kämpfer, Erdstoß und Bergsturz. |
| **Glutherz** | kolossal, schwebt, Boss Stufe 10 | greift an, hält Abstand | Glutregen, Glutausbruch und Glutlinge als Helfer. |

Die Bilder stammen aus der Szene [Kampfplatz](../scenes/kampfplatz.ts) auf flachem Wiesenboden. Runa steht zum Größenvergleich daneben.

| Gewöhnliche Wildtiere | Elitetiere |
|---|---|
| ![Reifwolf, Irrlicht, Dämmerwolf, Glutling, Geröllwicht, Borstenkeiler, Gezeitenkrabbe, Tauschleim, Dornkäfer und Moosling mit Namensschildern auf einer Wiese](szenenbilder/kampfplatz/wildtiere.webp) | ![Schlackenschrat, Riffknacker, Frostpranke und Moorschrat neben Runa](szenenbilder/kampfplatz/elite.webp) |

| Die fünf Bosse | Bosskampf |
|---|---|
| ![Glutherz, Reifkoloss, Gipfelkoloss, Riffkönigin und Urkeiler, daneben die winzig wirkende Runa](szenenbilder/kampfplatz/bosse.webp) | ![Der Urkeiler ruft seine Rotte, holt zum Erdstoß aus, und ein leuchtender Kreis zeigt die Fläche um Runa, die gleich getroffen wird](szenenbilder/kampfplatz/bosskampf.webp) |

![Derselbe Bosskampf im Abendlicht](szenenbilder/kampfplatz/bosskampf-abend.webp)

## Musikarena SHAR

Ein Wegweiser mit dem Ziel **Musikarena SHAR** führt dich zu einer Freilichtbühne. Zwischen den Sitzrängen verläuft ein breiter Mittelgang. Von dort siehst du die hellen Buchstaben **SHAR** in der dunklen Bühnenwand. Über die vordere Treppe erreichst du links die Orgel mit drei einzeln spielbaren Tasten und rechts zwei Klangschalen.

Die Arena kann im Flachland der gemäßigten Inseln, der Steppe, des mediterranen Bioms, der Alpen, der Hafermark und der Donnerweiden entstehen. Bei verstreuten oder dicht erschlossenen Fundorten sucht etwa jeder achte Seed einen Platz dafür. Die Arena braucht trockenen, sanft geneigten Grund und einen Weganschluss. Pro Insel gibt es höchstens eine. Der Seed bestimmt das Bühnensegel, die Festivalfarben und die Sitzränge.

Auf **Oval, 768 × 768** kannst du diese Bühnen über den ausgeschilderten Weg vom Bootssteg besuchen. [Prüfszene](../scenes/shar-musikarena.ts)

| Seed | Standort (X / Y / Z) | Bühnendach |
|---|---|---|
| `steppe:Sommerbühne 1~reich` | 129 / 50 / −115 | Safranfarbenes Firstsegel |
| `mediterran:Sommerbühne 47~reich` | 84 / 53 / 106 | Petrolfarbenes Doppelsegel |
| `alpen:Sommerbühne 126~reich` | −11 / 38 / −118 | Zinnoberfarbenes Doppelsegel |

| Steppenbühne vom Mittelgang | Mediterrane Bühne mit Doppelsegel |
|---|---|
| ![SHAR über den Orgeltasten und Klangschalen, vom Mittelgang aus gesehen](szenenbilder/shar-musikarena/buehnenfront.webp) | ![Petrolfarbenes Doppelsegel über der Bühne und seitliche Sitzränge](szenenbilder/shar-musikarena/mediterran-doppelsegel.webp) |

Auf der Alpeninsel liegt die Bühne gleich neben einem Appenzeller Hof. [Arena im Alpental](szenenbilder/shar-musikarena/alpenarena.webp) · [Gesamtansicht der Steppenbühne](szenenbilder/shar-musikarena/steppe-firstsegel.webp)

## Gasthof zum Kupferkessel

Im Herbstwald und auf gemäßigten Inseln führt ein Wegweiser zum **Gasthof zum Kupferkessel**. Unten liegt die Gaststube hinter einem steinernen Erdgeschoss mit Rundbogentür. Dort findest du Schanktresen, Fässer, Tische und den offenen Herd. Das Fachwerkgeschoss darüber kragt zur Straße und zum Hof hin vor. Eine Treppe an der Rückwand führt zur Stube und zur Gästekammer mit der Fundtruhe der Wirtsleute. Durch die Giebeltür gelangst du auf die überdachte Galerie über dem Stall. Von dort führt eine Außentreppe in den gepflasterten Kutschenhof mit Ziehbrunnen und Biertischen. Am Kesselschild mit Laterne erkennst du den Gasthof schon von Weitem.

Der Seed bestimmt Gefach (Kalk-, Stuck- oder Lehmputz), Fachwerkbild (Streben, Brustriegel oder Fußstreben), Balkenfarbe (Teerbraun oder Ochsenblut), Dachdeckung (Ziegel oder Schiefer) und die Seite des Brunnens. Auf **Oval, 768 × 768** erreichst du den Gasthof über den ausgeschilderten Weg vom Bootssteg. [Prüfszene](../scenes/kupferkessel.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `herbstwald:Kupferkessel 0~reich` | −125 / 54 / 174 | Kalkputz, Brustriegel, Ziegeldach |
| `herbstwald:Kupferkessel 3~reich` | −53 / 49 / 35 | Kalkputz, Fußstreben, Schieferdach |

| Hof mit Ziehbrunnen | Galerie und Außentreppe |
|---|---|
| ![Fachwerkgasthof mit Ziegeldach, Kesselschild und Ziehbrunnen im Kutschenhof](szenenbilder/kupferkessel/hof-ziegel.webp) | ![Stallflügel mit Galerie, Außentreppe und Schieferdach](szenenbilder/kupferkessel/galerie-schiefer.webp) |

[Schanktresen in der Gaststube](szenenbilder/kupferkessel/gaststube.webp)

## Greifenhorst am Klippenwind

Auf den Klippen, am Königsgipfel und auf der Tafelkrone steht der **Greifenhorst**, ein runder Turm für Greifenreiter. Durch die Rundbogentür betrittst du einen quadratischen Schacht. Seine Wände sind wie Waben mit Nistnischen durchbrochen. Eine Holztreppe windet sich in zwei Runden um den Mittelpfeiler nach oben. In dessen Nischen brennen Kupferlaternen. Oben liegt das Strohnest mit zwei Eiern hinter einem Flechtrand. Zinnen, vier Ecktürmchen mit Ziegelkuppeln und Sitzstangen mit Bannern rahmen die Plattform. Über der Tür ragt ein Landesteg mit Geländer und Windfahne hinaus. Im Futterschuppen am Turmfuß liegen das Flugbuch und eine Truhe mit Hafer.

Der Seed wählt Lehmziegel mit Kalkbändern oder Bruchstein der Insel, die Bannerfarbe und die Zahl der Sitzstangen. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg hinauf. [Prüfszene](../scenes/greifenhorst.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `klippen:Greifenhorst 0~reich` | −75 / 54 / 5 | Lehmziegel, Brokatbanner, drei Sitzstangen |
| `klippen:Greifenhorst 3~reich` | 43 / 56 / −56 | Bruchstein, Leinenbanner, zwei Sitzstangen |

| Lehmziegelturm mit Futterschuppen | Kalkstein auf der Kreideklippe |
|---|---|
| ![Runder Lehmziegelturm mit Kalkbändern, Ecktürmchen, Landesteg und Futterschuppen](szenenbilder/greifenhorst/lehmziegel.webp) | ![Greifenhorst aus hellem Bruchstein mit Landesteg über der Tür](szenenbilder/greifenhorst/bruchstein.webp) |

[Landesteg und Sitzstange](szenenbilder/greifenhorst/landesteg.webp) · [Blick den Schacht hinauf](szenenbilder/greifenhorst/nistwaben.webp)

## Stufentempel der Regenhüter

Im Regenwald und im Ebenholzdschungel steht der **Stufentempel der Regenhüter**, eine Pyramide aus fünf Terrassen mit vorspringenden Gesimsen. Eine steile, fünf Blöcke breite Treppe mit Wangen führt von einem gepflasterten Hof fünfzehn Stufen hinauf. Oben steht das Tempelhaus mit drei engen Kammern hintereinander, jede unter einem Kraggewölbe, das sich Schicht für Schicht schließt. Nur eine Tür führt hinein. In der hintersten Kammer steht eine Truhe auf einer Steinbank, und dort liest der Sternkundige. Über dem Dach erhebt sich ein durchbrochener Dachkamm. Seine Maske aus Jadebossen blickt mit leuchtenden Augen die Treppe hinab. Feuerschalen flankieren die Plattform und den Hof, auf dem Stelen mit Augenköpfen und zwei Regenbecken stehen.

Der Seed wählt das Mauerwerk aus Kalkstein mit Stuck, rotem Putz mit Kalksteinbändern oder Grünstein mit Tuffgesimsen. Er entscheidet auch, ob der Tempel freigelegt oder von Moos, Efeu und Büschen überwuchert ist. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zum Hof. [Prüfszene](../scenes/stufentempel.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `regenwald:Stufentempel 0~reich` | −73 / 46 / −130 | Grünstein, freigelegt |
| `regenwald:Stufentempel 5~reich` | 84 / 47 / −102 | Rotputz, überwuchert |
| `regenwald:Stufentempel 6~reich` | −56 / 61 / −114 | Kalkstein, überwuchert |

| Kalkstein, überwuchert | Grünstein mit Stelenhof |
|---|---|
| ![Kalksteinpyramide mit Efeu an den Terrassen, steiler Mitteltreppe und Dachkamm mit Maske](szenenbilder/stufentempel/kalkstein-ueberwuchert.webp) | ![Grünsteinpyramide mit Tuffgesimsen, Stelen und Regenbecken auf dem Hof](szenenbilder/stufentempel/gruenstein-stelenhof.webp) |

[Dachkamm in Rotputz](szenenbilder/stufentempel/rotputz-dachkamm.webp) · [Blick durch die Kammerflucht](szenenbilder/stufentempel/kammerflucht.webp)

## Unter der Insel

Ab Generator 98 ist jede Insel von zusammenhängenden Höhlen durchzogen. Ältere Welten behalten ihre Höhlen bis zum nächsten Zurücksetzen.

### Höhlennetz, Spalten und Blaue Löcher

Unter der Insel liegen große Kavernen in zwei Stockwerken. Von jeder zweigen fünf bis acht Gänge ab, die sich teilen, steigen, fallen und in Kammern enden. Trockene Galerien verbinden die Nachbarn, Schächte führen ins tiefe Stockwerk. In den Kavernen stehen Grundwasserseen oder Lavaseen. Unter dem Meer sind viele ganz geflutet. Tropfsteine hängen von der Decke, wachsen vom Boden und treffen sich zu Säulen. Je nach [Zone](#berghallen-und-höhlenzonen) kommen leuchtende Pflanzen, Eis oder Kristalle dazu.

An Land reißt der Boden zu **Klaffenden Spalten** auf, die bis zu den Höhlen hinabreichen. Beide Enden laufen als Rampe aus, du kommst also immer zu Fuß wieder heraus. Im Flachwasser öffnen sich **Blaue Löcher** in die gefluteten Kavernen. Bauwerke und Wege haben beim Platz Vorrang.

| Kaverne unter den Alpen | Spalte in der Wüste |
|---|---|
| ![Fackeln zwischen türkisen Eisnadeln in einer weiten Kaverne](szenenbilder/hoehlennetz/tropfsteinhalle.webp) | ![Eine dunkle Spalte durchschneidet einen Sandhang neben einem Hof](szenenbilder/hoehlennetz/spalte.webp) |
| **Grottensee im Regenwald** | **Lavasee im tiefen Stockwerk** |
| ![Stilles Wasser neben Moos und Leuchtpflanzen](szenenbilder/hoehlennetz/grottensee.webp) | ![Ein Lavasee beleuchtet die Wände hinter violetten Kristallschäften](szenenbilder/hoehlennetz/lavasee.webp) |

[Blaues Loch vor der Wüstenküste](szenenbilder/hoehlennetz/blaues-loch.webp) · [Prüfszene](../scenes/hoehlennetz.ts)

### Berghallen und Höhlenzonen

Hohe Berge sind innen hohl. Wo genug Fels über dem Boden steht, liegen eine oder mehrere **Berghallen** übereinander, in den Alpen bis weit über die Baumgrenze. Eine Wendelrampe führt aus der Kaverne unter dem Berg zu Fuß hinauf, von Halle zu Halle geht es genauso weiter.

Jede Kaverne und jede Berghalle gehört zu einer von sieben Zonen. Die Zone bestimmt Gestein, Boden, Bewuchs und das Wahrzeichen in der Mitte. Welche Zone vorkommt, hängt vom Biom darüber ab. Über Lavaseen gibt es nur Glut, Kristall und Gebein.

| Zone | Woran du sie erkennst |
|---|---|
| Tropfstein | Travertin, mächtige Säulen, Wasserfall mit leuchtendem Becken |
| Garten | Moos an Wänden und Boden, Leuchtpflanzen, Wasserfall |
| Pilz | mannshohe Schirme mit leuchtenden Kappen auf violettem Tuff |
| Kristall | schräge Schäfte aus Amethyst mit glühenden Spitzen |
| Frost | Eiswände, Schnee und türkise Eisnadeln |
| Glut | Basalt, ein Steg über den Lavasee und ein Lavafall von der Decke |
| Gebein | Schiefer mit Abdrücken und das begehbare Skelett eines Urtiers |

Wasser und Lava stehen im Fall still, bis du daneben gräbst. Lava beleuchtet jetzt ihre Umgebung, ein Glutsee verrät sich deshalb schon im Gang davor. Wasserfälle nehmen das Licht von Fackeln und Kristallen in der Nähe an.

| Tropfstein | Garten |
|:---:|:---:|
| ![Wasserfall neben Tropfsteinen im Schein einer Fackel](szenenbilder/hoehlenzonen/tropfstein.webp) | ![Moosbedeckte Höhle mit türkis leuchtenden Pflanzen](szenenbilder/hoehlenzonen/garten.webp) |
| **Pilz** | **Kristall** |
| ![Violette Pilzschirme mit leuchtenden Kappen](szenenbilder/hoehlenzonen/pilz.webp) | ![Violett glühende Kristallschäfte in einer dunklen Berghalle](szenenbilder/hoehlenzonen/kristall.webp) |
| **Frost** | **Glut** |
| ![Türkise Eisnadeln über einem Schneefeld im Berg](szenenbilder/hoehlenzonen/frost.webp) | ![Lavafall über einem Lavasee, der die Decke orange beleuchtet](szenenbilder/hoehlenzonen/glut.webp) |

[Skelett in der Gebeinzone](szenenbilder/hoehlenzonen/gebein.webp) · [Prüfszene](../scenes/unterwelt.ts) · [Zonen](../src/world/caves/zones/cave-zone.ts)

### Geheimgänge unter den Häusern

Auf Inseln mit der Dichte `~normal` liegen bis zu drei, auf `~reich` bis zu fünf Geheimgänge. Der Einstieg ist eine **Teppichluke** im Haus. Schließt du sie, sieht sie aus wie ein Teppich. Eine Leiter führt hinab in einen gemauerten Gang zum Nachbarhaus. Steht ein Haus allein, endet der Fluchtgang nach 22 bis 37 Blöcken blind. An seiner längsten Strecke sitzt eine **Drehbare Mauer**. Dahinter liegt ein Versteck mit gefüllter Truhe und manchmal ein Durchbruch in die Höhlen. Karte und Wegweiser verraten die Gänge nicht. Wer darüber wohnt, erzählt aber davon.

Teppichluke und Drehbare Mauer kannst du auch selbst an der Werkbank bauen. Auf `urban:Kontor~normal` (Oval, 512 × 512) liegen drei Gänge unter der Stadt.

| Offene Luke | Gang | Versteck |
|---|---|---|
| ![Aufgeklappte Teppichluke im Hausboden](szenenbilder/geheimgang/luke.webp) | ![Gemauerter Gang mit Balken und Laterne](szenenbilder/geheimgang/gang.webp) | ![Blick durch die gedrehte Mauer auf den Teppich im Versteck](szenenbilder/geheimgang/versteck.webp) |

[Prüfszene](../scenes/geheimgang.ts)

## Tempel des alten Orients

Drei Tempel greifen Bauformen aus Mesopotamien, Persien und Petra auf. Sie erscheinen ab Generator 98 auf Inseln mit der Dichte `~normal` oder `~reich`.

Die **Zikkurat der Abendsterne** steht in Wüste, Gipsdünen, Salzpfanne, Steppe, Savanne, Kupfercanyon, Sumpf und Schlamm. Drei Treppen treffen sich am Tor der ersten Terrasse, von dort geht es weiter hinauf zum Schrein mit seinen glasierten Ziegeln. Unter dem Teppich vor dem Altar liegt eine Luke zur Grabhalle.

Der **Feuertempel der vier Bögen** steht in Wüste, Gipsdünen, Salzpfanne, Vulkan, Rotbruch, Basaltwüste, Aschelande, Zedernhochland, Marmorkarst und Mediterran. Ein dunkler Umgang führt um den Kuppelraum, dessen vier Bögen sich zum Feueraltar öffnen. Das Feuer darauf zündest du selbst an.

Der **Verschüttete Felsentempel** liegt in allen Biomen unter der Erde. Auf reichen Inseln gibt es bis zu zwei. Seine Fassade ist aus der Wand einer trockenen Kaverne geschlagen. Hinter der Säulenhalle verbirgt eine drehbare Mauer die Schatzkammer. Auf der Karte ist er nicht verzeichnet.

| Zikkurat der Abendsterne | Feuertempel der vier Bögen |
|---|---|
| ![Stufenturm aus Lehmziegeln mit drei Treppen und glasiertem Schrein](szenenbilder/orienttempel/zikkurat.webp) | ![Dunkler Quaderbau mit Zinnen und grüner Kuppel](szenenbilder/orienttempel/feuertempel.webp) |
| **Fassade des Felsentempels** | **Säulenhalle dahinter** |
| ![Zweistöckige Felsfassade am Ende eines Höhlengangs](szenenbilder/orienttempel/felsentempel.webp) | ![Teppich zwischen gewundenen Säulen führt zum Altar](szenenbilder/orienttempel/halle.webp) |

[Schrein](szenenbilder/orienttempel/schrein.webp) · [Grabhalle](szenenbilder/orienttempel/grabhalle.webp) · [Feueraltar](szenenbilder/orienttempel/altar.webp) · [Fundorte](prefab-katalog.md#offenes-land) · [Prüfszene](../scenes/tempel.ts)

## Kuppelgehöft der Rostsippe

In der Savanne, im Kupfercanyon und in der Steppe steht das **Kuppelgehöft der Rostsippe**. Eine runde Lehmmauer mit angespitzten Pfählen umschließt den Hof. Hinein führt ein einziges Tor zwischen zwei Schnitzpfählen mit Schädelaufsätzen und einer Lederborte. Gleich dahinter stehen zwei Kriegspfähle mit Augenköpfen und Häuten. Um den Hof stehen spitze Lehmkuppeln mit Rippen aus dunklerem Lehm und schlüssellochförmigen Türen: die Kuppel des Sippenoberhaupts gegenüber dem Tor, zwei Wohnkuppeln, eine Küche mit Rauchloch über dem Herd und ein Stall mit Heu. In der Mitte steht der Kornspeicher, der nur eine Luke unter der Spitze hat. In der großen Kuppel liegen ein Teppich, ein Lager und eine Truhe mit Kupfer, ein Schnitzpfahl steht an der Rückwand.

Der Seed wählt Bernstein- oder Rotlehm und die Farbe der Häute. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zum Tor. [Prüfszene](../scenes/kuppelgehoeft.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `savanne:Kuppelgehöft 0~reich` | −75 / 43 / −1 | Bernsteinlehm, türkise Häute |
| `kupfercanyon:Kuppelgehöft 1~reich` | 140 / 58 / −47 | Rotlehm, Naturleder |
| `steppe:Kuppelgehöft 0~reich` | −11 / 46 / −147 | Rotlehm, Naturleder |

| Bernsteinlehm in der Savanne | Rotlehm im Kupfercanyon |
|---|---|
| ![Runde Lehmmauer mit Pfählen um spitze Lehmkuppeln, davor Treppe und Tor mit Schnitzpfählen](szenenbilder/kuppelgehoeft/savanne-bernsteinlehm.webp) | ![Rotes Kuppelgehöft auf rotem Canyonboden mit Zugangstreppe](szenenbilder/kuppelgehoeft/kupfercanyon-rotlehm.webp) |

[Tor mit Schnitzpfählen](szenenbilder/kuppelgehoeft/tor.webp) · [In der Kuppel des Oberhaupts](szenenbilder/kuppelgehoeft/haeuptlingskuppel.webp)

## Mondbrunnen der Silbertreppen

An den Mondseen ist der **Mondbrunnen der Silbertreppen** in den Boden gesenkt, ein Stufenbrunnen. Vier Terrassen, jede zwei Blöcke tiefer und zwei Ringe schmaler als die darüber, führen zu einem Becken. Darin steht eine Säule aus Mondbein mit einer Laterne, und Sternquell wächst im Wasser. Auf der Vorderseite und an beiden Flanken führen Paare kurzer Treppenläufe von Terrasse zu Terrasse. Sie stehen auf dem äußeren Ring der unteren Terrasse, damit man auf dem inneren Ring frei umhergehen kann. Von Stufe zu Stufe wechseln die Läufe zwischen Mitte und Ecken und zeichnen so Zickzacklinien in die Wände. Die Rückwand hat keine Treppen, dafür auf jeder Terrasse eine beleuchtete Nische mit Relief. Darüber steht ein zweigeschossiger Pavillon mit Arkade, Galerie und drei Dachkiosken. In seiner Halle liest die Sternkundige, und dort steht die Truhe. Eine Brüstung und vier Eckkioske rahmen die Öffnung.

Der Seed wählt Sandstein, Mondmarmor mit Schiefermosaik oder dunklen Schiefer mit Marmorfries. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Lücke in der Brüstung. [Prüfszene](../scenes/mondbrunnen.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `mondseen:Mondbrunnen 0~reich` | −72 / 50 / 39 | Sandstein |
| `mondseen:Mondbrunnen 1~reich` | −104 / 52 / 199 | Mondmarmor |
| `mondseen:Mondbrunnen 4~reich` | −10 / 61 / −56 | Schiefer |

| Mondmarmor | Schiefer |
|---|---|
| ![Weißer Stufenbrunnen mit blauen Einfassungen, Pavillon und Eckkiosken über einem Becken](szenenbilder/mondbrunnen/mondmarmor.webp) | ![Stufenbrunnen aus dunklem Schiefer mit hellem Fries und leuchtendem Becken](szenenbilder/mondbrunnen/schiefer.webp) |

[Treppenläufe im Zickzack](szenenbilder/mondbrunnen/treppenlaeufe.webp) · [Am Becken](szenenbilder/mondbrunnen/mondbecken.webp) · [Bei Nacht](szenenbilder/mondbrunnen/nacht.webp)

## Stabhalle am Frostfjord

Am Frostfjord steht die **Stabhalle**, eine hohe Halle aus aufrechten Planken auf einem Steinsockel. Ein niedriger Umgang mit offener Arkade und Laternen an den Ecken umschließt sie. Über seinem Pultdach steigt das steile Schindeldach des Schiffs auf, und auf dem First sitzt ein Glockentürmchen mit eigenem Dach. Alle vier Giebel tragen geschnitzte Drachenköpfe. Durch das Portal zwischen geschnitzten Wangen gelangst du in das Schiff. Dort tragen acht Masten die Wände, zu beiden Seiten des Mittelgangs stehen Bänke, und am Ende steht ein Tisch mit Laternen und Truhe. Neben der Halle steht ein Glockenstuhl, am Weg zwei Runensteine.

Der Seed wählt silbergraue oder Lärchenschindeln und Wände aus Teerholz oder heller Lärche. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zum Umgang. [Prüfszene](../scenes/stabhalle.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `frostfjord:Stabhalle 0~reich` | 87 / 62 / −5 | silbergraue Schindeln, Teerholz |
| `frostfjord:Stabhalle 2~reich` | −130 / 58 / −71 | Lärchenschindeln, Lärchenwände |

| Silbergrau und Teer | Lärche |
|---|---|
| ![Dunkle Stabhalle mit silbergrauen Schindeldächern, Glockentürmchen und Drachenköpfen](szenenbilder/stabhalle/silbergrau-teer.webp) | ![Helle Stabhalle mit rotbraunen Lärchenschindeln im Schnee, links der Glockenstuhl](szenenbilder/stabhalle/laerche-kiefer.webp) |

[Drachengiebel](szenenbilder/stabhalle/drachengiebel.webp) · [Im Umgang](szenenbilder/stabhalle/umgang.webp) · [Im Schiff](szenenbilder/stabhalle/schiff.webp)

## Schilfhalle der Moorfischer

Im Sumpf steht auf einem erhöhten Sockel aus Wurzelerde die **Schilfhalle der Moorfischer**, ein Gästehaus aus Schilf. Ein parabelförmiges Tonnengewölbe ruht auf dicken Bündelbögen, die vor die geflochtenen Matten dazwischen treten. Die Giebel sind vergittert, und zwei hohe Schilftürme rahmen den Eingang. Innen liegen an beiden Wänden Polster mit Teppichen davor. Am Eingang hält eine Feuerstelle mit zwei Kannen den Kaffee warm, und am hinteren Ende stehen Kisten und eine Truhe. Laternen hängen unter dem Scheitel.

Der Seed wählt Matten aus Weidengeflecht oder Bambuslamellen und rote oder grüne Teppiche. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Holztreppe vor dem Sockel. [Prüfszene](../scenes/schilfhalle.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `sumpf:Schilfhalle 0~reich` | −117 / 41 / 65 | Weidengeflecht, grüne Teppiche |
| `sumpf:Schilfhalle 3~reich` | −79 / 38 / −183 | Bambuslamellen, rote Teppiche |

| Eingang mit Schilftürmen | Rippen an der Flanke |
|---|---|
| ![Tonnengewölbe aus Schilfbündeln mit vergittertem Giebel und zwei Türmen auf einem Erdsockel](szenenbilder/schilfhalle/eingang-tuerme.webp) | ![Seitenansicht mit vorstehenden Bündelbögen über geflochtenen Matten](szenenbilder/schilfhalle/rippen-flanke.webp) |

[In der Gaststube](szenenbilder/schilfhalle/gaststube.webp)

## Ankermast an der Salzpfanne

Auf der Salzpfanne steht der **Ankermast**, ein Gitterturm mit vier eisernen Eckbeinen und einem Ringbalken alle vier Blöcke. Dazwischen sitzt durchsichtiger Gitterrost. Innen windet sich eine Holztreppe in zwei Runden zu einer Plattform mit Geländer und Laternen hinauf. Dort trägt eine eiserne Kabine den Ankerarm. An ihm hängt mit der Nase ein Starrluftschiff mit Kreuzleitwerk und Gondel. Am Fuß des Masts steht das Windenhaus aus Ziegeln mit Seiltrommel, Kisten und der Truhe der Mastmeisterin.

Der Seed wählt eine silberne, leinene oder ockerfarbene Hülle und ein rotes, kupfernes oder schwarzes Leitwerk. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zum Sockel. [Prüfszene](../scenes/ankermast.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `salzpfanne:Ankermast 1~reich` | 124 / 46 / −30 | silberne Hülle, rotes Leitwerk |
| `salzpfanne:Ankermast 3~reich` | 138 / 48 / 24 | ockerfarbene Hülle, Kupferleitwerk |

| Silber mit rotem Leitwerk | Ocker mit Kupferleitwerk |
|---|---|
| ![Gitterturm auf weißer Salzpfanne, an der Spitze ein silbernes Luftschiff mit rotem Leitwerk](szenenbilder/ankermast/silber-rot.webp) | ![Ockerfarbenes Luftschiff mit Gondel am Ankerarm über dem Gittermast](szenenbilder/ankermast/ocker-kupfer.webp) |

[Auf der Plattform](szenenbilder/ankermast/plattform.webp) · [Im Windenhaus](szenenbilder/ankermast/windenhaus.webp)

## Glockenturm im Lavastrom

Auf der Schlackeebene der Vulkaninsel ragt eine verputzte Ruine aus einem erstarrten Lavafeld, der **Glockenturm im Lavastrom**. Eine Basalttreppe führt auf den Strom und durch den obersten Rest des Portals in das offene Schiff. Durch ein früheres Wandfenster kommt man in den Turm. Dort windet sich eine Holztreppe um das Glockenseil bis unter die große Glocke. Vom zweiten Turm steht nur ein Stumpf mit Tisch und Laterne. An der Seitenwand des Schiffs geht es durch die Lavadecke hinab auf den alten Boden: Hier hängen gefundene Schlösser am Brett, die verschlossene Tür ist halb freigelegt, und die Truhe der Bergfrau steht neben den Kisten. Hinter der aufgebrochenen Rückwand steht noch eine Wand mit Nische, in der eine Laterne brennt.

Das Lavafeld hat Buckel, Fließwülste und gelappte Ränder und läuft auf das vorhandene Gelände aus. Vor den Rückseiten der Mauern hat es sich gestaut. Streifen aus Obsidian, Mulden voller Vulkanasche und einzelne glimmende Risse gliedern die Fläche. Fließende Lava gibt es nicht. Wo der Strom die Mauern berührt, sind sie bis zu drei Blöcke hoch schwarz verbrannt, an den Ecken am höchsten. An den abgebrochenen Mauerkronen liegt das Tuffmauerwerk frei, sonst ist der Putz geschlossen. Der Seed wählt Kalkweiß, Bimsputz oder Ockerlehm, als Turmabschluss eine Ziegelkappe, einen Schieferhelm oder einen offenen Glockenstuhl, und ob der Turm vom Portal aus links oder rechts steht. Auf **Oval, 768 × 768** führt bei den Seeds 3 und 7 der ausgeschilderte Weg vom Bootssteg zur Treppe. [Prüfszene](../scenes/lavaglockenturm.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `vulkan:Glockenturm 3~reich` | −141 / 37 / 62 | Kalkweiß, Schieferhelm, Turm links |
| `vulkan:Glockenturm 6~reich` | −163 / 36 / −50 | Bimsputz, offener Glockenstuhl, Turm rechts |
| `vulkan:Glockenturm 7~reich` | 173 / 39 / −76 | Kalkweiß, Ziegelkappe, Turm rechts |

| Ruine im Lavafeld | Treppe zum Portalrest |
|---|---|
| ![Heller Glockenturm mit Ziegelkappe und abgebrochene Mauern stehen in einem buckligen schwarzen Lavafeld auf rotbrauner Asche](szenenbilder/lavaglockenturm/lavafeld.webp) | ![Basaltstufen führen über die erstarrte Lava zum niedrigen Portal zwischen Turm und Turmstumpf](szenenbilder/lavaglockenturm/portal.webp) |

| Offener Glockenstuhl | Kammer unter dem Strom |
|---|---|
| ![Kupferne Glocke unter einem Balkenrahmen auf dem Turm, das Seil läuft durch die Schallöffnung nach unten](szenenbilder/lavaglockenturm/offener-glockenstuhl.webp) | ![Freigelegter Raum unter schwarzer Lavadecke mit Laterne, Schlösserbrett und Truhe](szenenbilder/lavaglockenturm/schlosskammer.webp) |

## Kragsteinhaus am halben Pass

Auf den Terrassen der Basaltwüste steht das **Kragsteinhaus am halben Pass**, das Rasthaus der Treiber, schwarz wie der Boden und mit heller Kalkung nachgezeichnet. Stufen führen durch das Tor in den Hof. Daneben lehnt der offene Türflügel, eine polierte Steinplatte mit hellem Sprung. Im Hof warten eine Tränke für die Ziegen und ein Ruheplatz unter dem Sonnensegel. Die Backstube hat zwei Öfen, einen Teigtisch und einen Mahlstein, das Lager liegt zwischen steinernen Querbögen. Außen an der Hauswand stecken die Stufen nur mit einem Ende im Mauerwerk. Die erste Treppe erreicht Wohnraum und Backstubendach, die zweite das Hausdach. Der Turm ist aus Lager, Wohnraum und Dach zugänglich. Innen führen ebensolche Kragstufen an der Zollkammer mit Waage und Truhe vorbei auf die Plattform mit vier vorspringenden Ausguckerkern.

Der Seed wählt weiße oder ockerfarbene Kalkung, Geschossbänder oder Eckquader, vier oder fünf Turmgeschosse und ein Sonnensegel in Ocker oder Leinen. Ein Sockel aus Basalt gleicht bis zu fünf Blöcke Höhenunterschied aus. Auf **Oval, 768 × 768** führt bei den Seeds 3, 6 und 7 der ausgeschilderte Weg vom Bootssteg zum Tor. [Prüfszene](../scenes/kragsteinhaus.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `basaltwueste:Kragsteinhaus 3~reich` | 180 / 50 / −103 | Weiß, Geschossbänder, vier Turmgeschosse, Leinensegel |
| `basaltwueste:Kragsteinhaus 6~reich` | −40 / 49 / 114 | Weiß, Geschossbänder, vier Turmgeschosse, Ockersegel |
| `basaltwueste:Kragsteinhaus 7~reich` | −9 / 53 / −85 | Ocker, Eckquader, fünf Turmgeschosse, Ockersegel |

| Haus auf den Basaltterrassen | Tor und Hof |
|---|---|
| ![Schwarzes Haus mit weißen Bändern, Hofmauer und schlankem Turm auf dunklen Terrassen](szenenbilder/kragsteinhaus/pass.webp) | ![Blick über das Tor mit schwarzem Sturz in den hell gepflasterten Hof mit Sonnensegel, Tränke und Treppen an der Hauswand](szenenbilder/kragsteinhaus/hof.webp) |

| Gesprungene Tür und Kragtreppe | Wohnraum |
|---|---|
| ![Einzelne schwarze Stufen ragen vor weißem Grund aus der Hauswand, links der Türflügel mit hellem Sprung](szenenbilder/kragsteinhaus/kragtreppe.webp) | ![Langer Raum mit gestreifter Steinbalkendecke, Tisch, Bank, Teppichen und zwei Betten am Ende](szenenbilder/kragsteinhaus/wohnraum.webp) |

## Rossgöpel am Knopfschacht

Zwischen den Fichten steht ein großes Schindelzelt mit einem langen Haus am Rücken, der **Rossgöpel am Knopfschacht**. Eine Steintreppe führt durch den vorderen Giebel in die Rennbahn. Dort liefen die Pferde um eine senkrechte Welle mit Schwengel und Seilkorb, an der Wand stehen noch Stall und Futter. Zwei Seile laufen vom Korb ins Schachthaus, über Seilscheiben und in den Schacht. Ein Kübel hängt oben, der andere steht unten. Im Schachthaus liegen Zinnerz und ein Gießherd für Knöpfe, auf dem First hängt die Schichtglocke. Eine Seitentür führt zur Halde.

Hinter einem Geländer geht es über zwei Leitern mit einer Ruhebühne dazwischen zwölf Blöcke hinab. Der ausgemauerte und verzimmerte Stollen führt mit Gleis und Laternen zurück bis genau unter die Welle. Dort stecken vier Zinnerze in einer Reihe und ein fünftes daneben. Davor steht die Truhe der Bergleute.

Der Seed wählt silbergraue Schindeln, rotbraune Schindeln oder Teerbretter, eine Wetterfahne oder eine Rauchhaube auf der Spitze und ob die Halde, vom Eingang aus gesehen, links oder rechts liegt. Auf **Oval, 768 × 768** führt bei den drei Seeds der Tabelle der ausgeschilderte Weg vom Bootssteg zur Treppe. [Prüfszene](../scenes/rossgoepel.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `nadelwald:Rossgöpel 0~reich` | −13 / 50 / −184 | Teerbretter, Rauchhaube, Halde links |
| `nadelwald:Rossgöpel 6~reich` | 61 / 44 / −2 | Rotbraune Schindel, Wetterfahne, Halde rechts |
| `nadelwald:Rossgöpel 7~reich` | 81 / 49 / −12 | Silbergraue Schindel, Wetterfahne, Halde links |

| Schindelkegel im Wald | Kegel und Schachthaus |
|---|---|
| ![Hoher grauer Schindelkegel mit angebautem Langhaus ragt aus dunklem Fichtenwald, davor ein gepflasterter Weg](szenenbilder/rossgoepel/schindelkegel-im-wald.webp) | ![Rotbrauner Stufenkegel mit Wetterfahne, dahinter das Satteldach des Schachthauses mit Glockenreiter](szenenbilder/rossgoepel/kegel-und-schachthaus.webp) |

| Rennbahn | Stollen |
|---|---|
| ![Runder Raum mit senkrechter Welle, Schwengel und geflochtenem Seilkorb unter dem Kegeldach](szenenbilder/rossgoepel/rennbahn.webp) | ![Ausgemauerter Stollen mit Türstöcken aus Holz, Gleis, Laternen und Zinnerz am Ende](szenenbilder/rossgoepel/stollen.webp) |

## Giebelzeile am Sodengang

Auf einer Wiese im Birkenhain stehen fünf Holzgiebel nebeneinander, dahinter ist das Haus ein grüner Hügel: die **Giebelzeile am Sodengang**. Eine Kalksteintreppe führt über die Grasböschung auf den gepflasterten Hof mit zwei Beeten und einer Regentonne. Schmiede und Lager haben eigene Türen zum Hof. Die mittlere Tür führt in die Diele, von der links die Gaststube und rechts die Schreibstube mit trocknender Birkenrinde abgehen.

Hinter der Diele beginnt der Sodengang, einen Block breit und mit Birkenrahmen gestützt. An ihm liegen die Küche mit offenem Feuer unter dem Rauchloch und gegenüber die Speisekammer. Am Ende quert die hintere Stube mit sechs Betten und der Truhe der Hebamme. Von dort geht eine Hintertür ins Freie.

Der Seed wählt Giebel in Kalkweiß, Birke natur oder Ocker, als Bewuchs Wiese, Moos oder Heide und ob die Hintertür, vom Hof aus gesehen, rechts oder links liegt. Auf **Oval, 768 × 768** führt bei den drei Seeds der Tabelle der ausgeschilderte Weg vom Bootssteg zum Hof. [Prüfszene](../scenes/giebelzeile.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `birkenhain:Giebelzeile 2~reich` | −55 / 43 / 163 | Kalkweiß, Wiese, Hintertür links |
| `birkenhain:Giebelzeile 4~reich` | 40 / 38 / −70 | Ocker, Wiese, Hintertür rechts |
| `birkenhain:Giebelzeile 6~reich` | −204 / 38 / −128 | Ocker, Heide, Hintertür links |

| Fünf Giebel am Hang | Hof |
|---|---|
| ![Reihe aus fünf ockerfarbenen Giebeln vor einem grasbewachsenen Hügel zwischen Birken](szenenbilder/giebelzeile/fuenf-giebel.webp) | ![Weiße Holzgiebel mit Birkenrahmen an den Türen, davor gepflasterter Hof und Treppe über die Grasböschung](szenenbilder/giebelzeile/hof.webp) |

| Diele und Sodengang | Hintere Stube |
|---|---|
| ![Blick aus der holzverkleideten Diele in den schmalen Gang mit Laternen](szenenbilder/giebelzeile/sodengang.webp) | ![Lange Stube mit Betten an der Wand, Tischen mit Krügen und offener Hintertür am Ende](szenenbilder/giebelzeile/hintere-stube.webp) |

## Kerbturm der Truhenschreinerin

Auf den Graten des Zedernhochlands steht der **Kerbturm der Truhenschreinerin**. Sein Schaft ist quer gestreift: Lagen aus hellem Stein wechseln mit Zedernbalken, deren Köpfe an den Ecken überstehen. Oben kragt ein Holzgang auf zwei Reihen Balken aus, darüber sitzt ein breites Dach aus umlaufender Schleppe und Sattel. Der Sockel aus Blauschiefer gleicht den Hang aus. Eine Treppe auf der Bergseite führt zum Vorhof mit der offenen Bretterdarre.

Jedes Stockwerk gehört zu einem Arbeitsschritt. Unten lagern Scheite und Kisten, darüber liegen die Werkstatt, das Lager für fertige Truhen und die Kammer der Schreinerin. Die vier Treppenläufe führen im Uhrzeigersinn an den Wänden entlang, in der Mitte steht ein durchgehender Zedernstamm. In der Spanstube unter dem Dach stecken die Späne in Fächern am Stamm. Dort steht auch die Truhe mit Silber, einem Saphir und Zedernkernen. Drei Türen führen auf den Gang, der einmal um den Turm läuft.

Der Seed wählt ein Dach aus Schiefer oder Zedernschindeln, eine Brüstung aus Zedernkassetten oder Latten und die Seite der Bretterdarre. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Treppe. [Prüfszene](../scenes/kerbturm.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `zedernhochland:Kerbturm 0~reich` | 102 / 122 / −18 | Zedernschindeln, Lattengeländer, Darre an der Ostseite |
| `zedernhochland:Kerbturm 2~reich` | 48 / 84 / 154 | Schiefer, Zedernkassetten, Darre an der Westseite |

| Über den Zedern | Vorhof mit Bretterdarre |
|---|---|
| ![Gestreifter Turm mit breiterer Holzkrone und Schieferdach über dem Zedernwald](szenenbilder/kerbturm/fernblick-schiefer.webp) | ![Turm aus Stein- und Zedernlagen mit überstehenden Balkenköpfen, daneben die offene Darre](szenenbilder/kerbturm/vorhof-zeder.webp) |

[Krone mit Schieferdach](szenenbilder/kerbturm/krone-schiefer.webp) · [In der Spanstube](szenenbilder/kerbturm/spanstube.webp)

## Stufenofen der grünen Schüsseln

Im Smaragdtal zieht der **Stufenofen der grünen Schüsseln** den Hang hinauf: ein langer Kammerofen aus Ziegeln unter getreppten Satteldächern, oben ein Schornstein, unten das Feuermaul. Der Weg endet auf der oberen Terrasse mit Drehstube, Trockengestell, Schlämmbottich und Tonhaufen. Von dort führen unter dem Dach zwei Schürgänge neben dem Ofen hinab zum Schürplatz. Durch das Feuermaul steigt man innen Kammer für Kammer wieder hinauf, vorbei an Krügen, Brennkapseln und Schüsseln. Im Feuerkopf glüht der Glutablass, zwei Lagerfeuer warten darauf, angezündet zu werden. In der obersten Kammer stehen nur grüne Schüsseln, die klingen, wenn man sie anschlägt, und die Truhe mit dem Smaragd, nach dem die Glasur abgestimmt wird. Neben den unteren Kammern liegt die grüne Scherbenhalde.

Der Bau folgt dem Gelände. Jeder Boden liegt ein oder zwei Blöcke tiefer als der Boden darüber. An steilen Stellen steht der Ofen auf einem Sockel, auf flachem Grund gräbt er sich ein. Der Seed wählt den Ofenstein (Ziegel, Honigklinker oder roter Verband), vier oder fünf Kammern und Lärchenschindeln oder Schiefer. Auf **Oval, 768 × 768** führt bei beiden Beispielen der ausgeschilderte Weg vom Bootssteg zur Terrasse. [Prüfszene](../scenes/stufenofen.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `smaragdtal:Stufenofen 2~reich` | 132 / 62 / −132 | Honigklinker, 4 Kammern, Schiefer |
| `smaragdtal:Stufenofen 10~reich` | −62 / 80 / −87 | Honigklinker, 5 Kammern, Lärchenschindeln |

| Am Hang | Scherbenhalde und Schürplatz |
|---|---|
| ![Sechs getreppte Schindeldächer ziehen zwischen gelben Lärchen einen grünen Hang hinauf, oben steht ein Ziegelschornstein](szenenbilder/stufenofen/hang.webp) | ![Schieferdächer in Stufen, davor ein Haufen aus grünen und roten Keramikscherben und ein gepflasterter Platz mit Brennholz](szenenbilder/stufenofen/scherbenhalde.webp) |

| Feuermaul in der Dämmerung | Blick durch die Kammern |
|---|---|
| ![Ziegelwand unter einem Schiefergiebel, hinter Kupfergittern glüht der Feuerkopf](szenenbilder/stufenofen/feuermaul.webp) | ![Schmaler Ziegelgang mit Treppen, seitlich Regale mit grünen Schüsseln, Krügen und Tongefäßen](szenenbilder/stufenofen/kammern.webp) |

## Rufturm der sieben Dächer

Im Nebelwald ragt der **Rufturm der sieben Dächer** über die Baumkronen. Sieben Traufdächer liegen dicht übereinander und werden nach oben schmaler, zwischen ihnen ist nur eine schmale Reihe aus Fenstern und Bambuslamellen zu sehen. Auf der Spitze sitzt grüne Keramik. Am Fuß liegt eine offene Halle mit zwölf Randsäulen. Um ihre Feuerstelle stehen drei Bänke zwischen den vier Hauptsäulen. Auf dem gepflasterten Rufplatz davor brennen zwei Papierlaternen.

Eine Holztreppe an der Rückseite führt auf den Rufboden. Von dort steigt ein zweiter Lauf zum Kerbholzboden, wo die Hölzer der Familien in Fächern liegen. Beide Böden sind in der Mitte offen, sodass du von der Feuerstelle bis zur Trommel hinaufsiehst. Eine Leiter führt durch eine Luke in die Trommelstube. Die Truhe enthält Kupferbarren, eine Kupferaxt, ein Feueranzünder für die Feuerstelle und Pfifferlinge.

Der Seed wählt Dächer aus Zedernschindeln, Schiefer oder Kupfer und eine Spitze mit Quarzlaterne auf Tauperlenfliese oder mit gestapelten Krügen. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zum Rufplatz. [Prüfszene](../scenes/rufturm.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `nebelwald:Rufturm 0~reich` | −75 / 52 / −178 | Schiefer, Tauperle |
| `nebelwald:Rufturm 1~reich` | 168 / 60 / −98 | Kupfer, Krugstapel |
| `nebelwald:Rufturm 2~reich` | −101 / 39 / −186 | Zedernschindeln, Tauperle |

| Kupferdächer über dem Wald | Rufplatz mit Feuerhalle |
|---|---|
| ![Schlanker Turm mit sieben grünen Kupferdächern auf einer Waldkuppe](szenenbilder/rufturm/fernblick-kupfer.webp) | ![Turm mit sieben Schieferdächern über einer offenen Halle, davor der Rufplatz mit Laternen](szenenbilder/rufturm/rufplatz-schiefer.webp) |

[Dächer aus Zedernschindeln](szenenbilder/rufturm/daecher-zeder.webp) · [Kerbholzboden](szenenbilder/rufturm/kerbholzboden.webp)

## Moorlichtglocke am Blasengrund

Im Leuchtmoor steht die **Moorlichtglocke am Blasengrund**, ein Gasbehälter für Sumpfgas. Eine genietete Blechglocke hängt in einem gemauerten Wasserbecken zwischen acht hohen Führungsständern. Auf ihrem Scheitel liegt ein bemooster Stein. Der Weg endet auf einem Vorplatz mit Beerenbeet und Laternen. Durch das Reglerhaus mit Druckregler, Flaschenbord und Laternengestell geht es auf die Beckenmauer. Dort führt ein Mannloch ins Innere der Glocke. Um das Wasser läuft ein Bretterring, in der Mitte steigt ein Rohr mit grün leuchtenden Schaugläsern auf, und an der Rückwand steht die Truhe. Ein Treppenturm neben dem Becken führt auf den Laufring über den Ständern, von dem man auf den Scheitel hinabsieht. Ein Haken am Laternengestell bleibt leer.

Der Seed wählt den Füllstand mit drei, vier oder fünf Nietreihen und damit die Höhe der Glocke, das Blech aus Patina, Kupfer oder Zinn und ein Gerüst aus Eisen oder Teerholz. Auf **Oval, 768 × 768** führt beim ersten Beispiel der ausgeschilderte Weg vom Bootssteg zum Vorplatz. [Prüfszene](../scenes/moorlichtglocke.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `leuchtmoor:Moorlichtglocke 1~reich` | 95 / 49 / −45 | drei Nietreihen, Patina, Eisen |
| `leuchtmoor:Moorlichtglocke 5~reich` | −38 / 47 / −192 | vier Nietreihen, Kupfer, Teerholz |

| Über den Baumkronen | Vorplatz und Reglerhaus |
|---|---|
| ![Grüne Metallglocke mit kupfernen Nietreihen zwischen acht grauen Ständern mit Laufring über einem dichten Moorwald](szenenbilder/moorlichtglocke/fernsicht.webp) | ![Hohe Kupferglocke in einem dunklen Holzgerüst, davor ein Ziegelhaus mit Patinadach, Laternenpfosten und Beerenbeet](szenenbilder/moorlichtglocke/vorplatz.webp) |

| Nachts am Becken | In der Glocke |
|---|---|
| ![Glocke bei Nacht unter Polarlicht, grünes Licht aus dem Beckenrand streift Blech und Ständer](szenenbilder/moorlichtglocke/nacht.webp) | ![Dunkler runder Blechraum mit Wasser in der Mitte, einem Gitterrohr mit leuchtenden Schaugläsern und einer Truhe](szenenbilder/moorlichtglocke/glocke.webp) |

## Sternendach der Steuerleute

Auf der Südsee steht an der Küste das **Sternendach**, eine große Versammlungshalle ohne Wände. Das Strohdach ruht auf niedrigen Korallenplatten und reicht auf allen Seiten fast bis zu ihnen herab. An beiden Firstenden ragt ein dunkler Mangrovenkiel auf. Zum Meer hin liegt ein gefächerter Vorplatz mit Windrose, Terrakottalinien und paarweise gesetzten Peilsteinen. Dazwischen führt eine Treppe vom Strand hinauf. Unter dem Dach stehen Hocker auf Matten, und auf den Latten zwischen den Sparren liegen Muscheln. Die kleine Schale aus der Geschichte hängt am dritten Sparren von der Seeseite. Eine zwei Blöcke breite Treppe steigt zum Boden der Steuerleute mit Kartentisch und Truhe. Darunter liegt ein Plankenboot.

Der Seed wählt das Dachende als Vollwalm oder mit offener Giebelluke aus Bambus, drei oder vier Paare Peilsteine und Bodenmatten aus Weidengeflecht oder Bambuslamellen. Er bestimmt auch, auf welchen Latten Muscheln liegen. Auf **Oval, 768 × 768** führt auf fast allen gemessenen Inseln ein ausgeschilderter Weg vom Bootssteg zum Vorplatz. [Prüfszene](../scenes/sternendach.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `suedsee:Sternendach 0~reich` | −217 / 41 / 12 | Vollwalm, drei Paare, Weidengeflecht |
| `suedsee:Sternendach 1~reich` | 191 / 38 / 155 | Giebelluke, vier Paare, Weidengeflecht |

| Vom Meer, mit Giebelluke | Peilhof vor dem Vollwalm |
|---|---|
| ![Strohdach mit zwei Kielen auf einem Korallensockel zwischen Palmen, davor Peilsteine und Treppe zum Strand](szenenbilder/sternendach/ferne.webp) | ![Drei Paare Peilsteine mit Terrakottalinien auf dem Vorplatz, dahinter das Walmdach auf niedrigen Platten](szenenbilder/sternendach/peilhof.webp) |

[Halle mit Sparren, Muscheln und Treppe](szenenbilder/sternendach/halle.webp) · [Boden der Steuerleute unter der Giebelluke](szenenbilder/sternendach/firstboden.webp)

## Zählhaus am Windturm

In der Perlenlagune steht auf einer Wiese das **Zählhaus**, ein Hofhaus mit hellen Kalkpfeilern und einem hohen Windturm an einer hinteren Ecke. Vier Flügel umschließen einen Hof mit Palme und Brunnen. Auf der Turmseite liegt die Siebstube mit Sieben, Waage und Sortiertischen. Sie öffnet sich zum Fuß des Windturms, dessen acht Schlitze oben auf allen vier Seiten offen sind. Dort steht auch der Schrank mit der Abrechnung aus der Geschichte. Gegenüber liegt das Lager. Aus der Loggia hinter dem Hof führt eine Marmortreppe aufs Dach und von dort in den Empfangsraum über dem Eingang. Über seinen Fenstern sitzen zwei Blöcke hohe farbige Scheiben, innen stehen Polsterbänke, Tische und die Truhe.

Der Seed wählt Wandfelder aus Stuckputz, Perlmuttstein oder Elfenbeinfliese, ein Glasband in Bernstein, Grün oder Violett und den Windturm links oder rechts hinten. Mit dem Turm tauschen auch Siebstube, Lager und Treppe die Seite. Auf **Oval, 768 × 768** führt ein ausgeschilderter Weg vom Bootssteg zum Eingang. [Prüfszene](../scenes/zaehlhaus.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `perlenlagune:Zählhaus 8~reich` | −133 / 44 / 109 | Elfenbeinfliese, Bernstein, Windturm rechts |
| `perlenlagune:Zählhaus 10~reich` | −195 / 39 / −29 | Stuckputz, Bernstein, Windturm links |

| Über den Palmen, Windturm rechts | Eingang, Windturm links |
|---|---|
| ![Helles Hofhaus mit Empfangsraum und hohem Windturm auf einer Wiese zwischen Palmen](szenenbilder/zaehlhaus/ferne.webp) | ![Fassade mit Kalkpfeilern, Marmorstufen und farbigen Scheiben im Obergeschoss, dahinter der Windturm](szenenbilder/zaehlhaus/eingang.webp) |

[Siebstube mit Blick zum Turmfuß](szenenbilder/zaehlhaus/siebstube.webp) · [Empfangsraum unter den farbigen Scheiben](szenenbilder/zaehlhaus/empfang.webp)

## Schwesternwarft über dem Watt

Im Schlamm liegt auf einem aufgeschütteten Hügel die **Schwesternwarft über dem Watt**: ein langes Reetdachhaus mit Spitzgiebel über der Tür, eine Kate und ein Fluchtspeicher auf Steinpfeilern, dessen Mast mit Laterne alles überragt. Eine Ziegeltreppe führt die Böschung hinauf zum Fething, dem Teich in der Mitte, auf dem Wassernüsse schwimmen. Im Langhaus liegen Stube, Küche und Stall unter einem Dach, eine Leiter führt auf den Heuboden. An der Hauswand fängt der Sood das Regenwasser vom Dach auf. Neben der Tür lehnen die Stelzen des Boten, in der Kate steht der Koffer seiner Schwester. Über eine Außentreppe erreicht man die Kammer des Speichers mit zwei Polsterbänken und der Truhe mit Haferkeksen, Hafer und Fliesen.

Der Seed wählt Mauern aus Schlickziegel, Kalkschlämme oder Rotstein, einen Warftfuß aus Steindecke, Grassoden oder Muschelkalk und die Seite des Fluchtspeichers. Kate und Speicher tauschen dabei die Plätze. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Warfttreppe. [Prüfszene](../scenes/schwesternwarft.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `schlamm:Schwesternwarft 1~reich` | −123 / 44 / 65 | Schlickziegel, Steindecke, Speicher links |
| `schlamm:Schwesternwarft 2~reich` | −148 / 40 / −14 | Schlickziegel, Grassoden, Speicher rechts |
| `schlamm:Schwesternwarft 4~reich` | −108 / 48 / −23 | Schlickziegel, Grassoden, Speicher rechts |

| Warft aus der Ferne | Aufgang zum Fething |
|---|---|
| ![Ziegellanghaus und Speicher auf einer grünen Warft hinter dem Holzsteg](szenenbilder/schwesternwarft/ferne.webp) | ![Ziegeltreppe auf eine Warft mit grauem Steinfuß, oben ein Teich zwischen Langhaus, Kate und einem Speicher auf Steinpfeilern](szenenbilder/schwesternwarft/aufgang.webp) |

| Am Fething | In der Stube |
|---|---|
| ![Teich mit Wassernüssen vor einem Backsteinhaus mit Spitzgiebel, rechts die Außentreppe des Speichers](szenenbilder/schwesternwarft/fething.webp) | ![Backsteinstube mit freistehenden Holzpfosten, Bett, Polsterbänken, Tisch, Laterne und Bücherregal](szenenbilder/schwesternwarft/doens.webp) |

## Riegelgasse im Kreidehang

Auf der Landseite der Kreidewände liegt die **Riegelgasse**, eine Straße aus sechs Kammern in zwei Stufen. Von oben sieht man eine Grasfläche mit vier Ziegelschloten und einem Beet Felsenfenchel. Am einen Ende führen fünf Stufen durch die Felswand in die obere Gasse, am anderen eine offene Treppe weiter in die untere. Das Dach der unteren Reihe ist der Weg der oberen. Zehn Türen stehen unter den Zedernvordächern, vier davon sind mit Rötel auf den Fels gemalt. Hinter den echten liegen Wächterkammer, Kreidestube und Taubenschlag, darunter Backhöhle, Keller und Riegelkammer mit der Truhe. Geschlossene Türen lassen sich öffnen. Innen sitzt links neben jeder Tür der eiserne Riegel.

Der Seed wählt Türfassungen aus Zeder, Feuerstein oder Ziegel, die Treppenseite Ost oder West und als Dachzeichen ein Glockentürmchen oder einen hohen Backschlot. Die Höhe der Wiese richtet sich nach dem Hang: Auf mäßigem Gefälle liegt die untere Gasse leicht im Boden, auf steilem steht ihre Brüstung auf einer Kreidewand mit Feuersteinlagen. Ebenes Gelände wählt der Generator nicht. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Dachwiese. [Prüfszene](../scenes/riegelgasse.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `kreidebruch:Riegelgasse 1~reich` | −40 / 79 / 35 | Zeder, Treppe Ost, hoher Backschlot |
| `kreidebruch:Riegelgasse 7~reich` | −48 / 75 / −184 | Ziegel, Treppe West, Glockentürmchen |

| Aus 60 Blöcken Entfernung | Schauseite mit Glockentürmchen |
|---|---|
| ![Zwei gestaffelte Türreihen unter Zedernvordächern im weißen Hang, darüber Wiese und hoher Ziegelschlot](szenenbilder/riegelgasse/hang-backschlot.webp) | ![Obere und untere Gasse mit offener Treppe, Trockenmauern und Schieferhelm über der Wächterkammer](szenenbilder/riegelgasse/schauseite-glockentuermchen.webp) |

[Gemalte und echte Tür nebeneinander](szenenbilder/riegelgasse/gemalte-tuer.webp) · [Wächterkammer mit Glockenseil und Riegel](szenenbilder/riegelgasse/waechterkammer.webp)

## Horchmauer am zweiten Ruf

Auf den Gipsdünen steht die **Horchmauer am zweiten Ruf**, eine lange weiße Wand ohne Fenster, die sich wie ein liegendes Segel zum Tal öffnet, mit einem Band aus grünem Kupfer am Fuß und einem an der Krone. Daneben steht eine runde Horchschale aus hellem Marmor aufrecht auf einem Gipsblock, gefasst in einen Ring aus grünem Kupfer. Vor ihrer Mitte trägt ein eiserner Mast das Hörrohr. Der Weg kommt von der Dünenseite und führt zwischen Wand und Schale hindurch auf das Vorfeld. Dort steht im Brennpunkt der Wand der Rufstein in einem Ring aus Mosaik. Ein schmaler Schlitz in der Wandmitte öffnet sich zur Horchstube, die unter einem Segeltuchdach zwischen zwei Streben sitzt, mit Bett, Büchern und Kessel. Hinter der Wand stehen dreieckige Streben mit Durchgängen. Eine Treppe führt auf den Laufgang der Wandkrone, zwei Stufen führen hinab in die Rufkammer unter der Schale. Dort steht die Truhe mit Proviant, Zinn und Segeltuch.

Der Seed wählt die Seite der Horchschale, eine Wand von 23 oder 19 Blöcken Länge und eine Wandhaut aus Kalkschlämme, Elfenbeinfliesen oder verwittertem Putz mit Sandwehen am Fuß. Auf **Oval, 768 × 768** führt der ausgeschilderte Weg vom Bootssteg zur Terrasse hinter der Wand. [Prüfszene](../scenes/horchmauer.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `gipsduenen:Horchmauer 2~reich` | 155 / 40 / 227 | Verwitterter Putz, 23 Blöcke, Schale rechts |
| `gipsduenen:Horchmauer 3~reich` | 205 / 42 / 150 | Elfenbeinfliesen, 23 Blöcke, Schale links |
| `gipsduenen:Horchmauer 8~reich` | 166 / 41 / 52 | Elfenbeinfliesen, 19 Blöcke, Schale rechts |

| Wand und Schale aus der Ferne | Vorfeld mit Rufstein |
|---|---|
| ![Gebogene helle Wand mit zwei grünen Kupferbändern und daneben eine runde helle Schale im grünen Kupferring, beide über einem Strand vor einer Düne](szenenbilder/horchmauer/ferne.webp) | ![Wand aus hellen Fliesen über einem gepflasterten Vorfeld mit Rufstein und Salzlaternen, rechts die kreisrunde Schale mit Mast auf ihrem Block](szenenbilder/horchmauer/vorfeld.webp) |

| Streben, Stube und Kronentreppe | In der Rufkammer |
|---|---|
| ![Rückseite der Wand mit abgestuften Streben, einem Anbau unter Segeltuch und einer Treppe zur Krone, links die Schale auf zwei hohen Scheiben](szenenbilder/horchmauer/strebengang.webp) | ![Kammer aus Gips mit Parkett, Truhe, Krug, Bücherregal und Tisch unter einer Laterne, in der Decke ein Kupfergitter](szenenbilder/horchmauer/rufkammer.webp) |

## Glashaus der stillen Steine

An den Hängen des Kristallhochlands steht das **Glashaus der stillen Steine**, das Zunfthaus der Kristallsammler. Auf einem runden Granitsockel, der talseitig bis zum Boden reicht, sitzt eine achteckige Trommel mit einer spitzen Kuppel aus farbigem Bleiglas. Zwei Marmortreppen führen vom Vorplatz auf die Terrasse mit dem Stand der Sammler. Im Kuppelsaal hängen zwölf Funde an Fäden von der Kuppel, zwischen Quarz, Amethyst und Sonnenlinsen auch ein Blechknopf. Zwei schmale Treppen führen beiderseits einer beleuchteten Wassertreppe in den Raum im Sockel hinab. Dort liegen das Waschbecken, eine Waage, Schafwolle, ein Bett, ein Schreibtisch und die Truhe. Eine Tür führt von dort ebenerdig zurück auf den Vorplatz.

Der Seed wählt violettes, bernsteinfarbenes oder grünes Glas, die Kuppel als schlanke Knospe oder bauchige Zwiebel und Rippen aus Patina, Kupfer oder Zinn. Die Beispiele liegen auf **Oval, 768 × 768**. [Prüfszene](../scenes/glashaus-der-stillen-steine.ts)

| Seed | Standort (X / Y / Z) | Ausführung |
|---|---|---|
| `kristallhochland:Glashaus 0~reich` | −103 / 64 / −155 | Violett, Knospe, Zinn |
| `kristallhochland:Glashaus 6~reich` | −122 / 94 / 71 | Grün, Zwiebel, Patina |
| `kristallhochland:Glashaus 10~reich` | −85 / 69 / −153 | Bernstein, Knospe, Patina |

| Am Hang | Vorplatz mit beiden Treppen |
|---|---|
| ![Spitze Glaskuppel mit grauen Rippen auf einem hohen runden Granitsockel zwischen violetten Hängen und gelben Lärchen](szenenbilder/glashaus-der-stillen-steine/fernsicht.webp) | ![Bernsteinfarbene Glaskuppel mit grünen Rippen, davor zwei Marmortreppen und dazwischen die Tür in den Sockel](szenenbilder/glashaus-der-stillen-steine/front.webp) |

| Unter der Kuppel | Nachts |
|---|---|
| ![Blick in die Kuppel mit Laternenkrone, Quarz, Amethyst und Sonnenlinsen an Fäden](szenenbilder/glashaus-der-stillen-steine/kuppelsaal.webp) | ![Glaskuppel bei Nacht, Laternen scheinen durch Gitter und Scheiben auf die Terrasse](szenenbilder/glashaus-der-stillen-steine/nacht.webp) |

## Appenzeller Höfe und Almhütten

Auf den tiefer gelegenen Wiesen der Alpen stehen zwei Appenzeller Hoftypen. Beim **Kreuzfirsthof** schaut der hohe Wohngiebel ins Tal, die lange Scheune schließt mit quer laufendem First an. Beim **Heidenhaus** liegen Stube und Stall nebeneinander unter einer langen Traufe. An den hell gerahmten Fensterreihen erkennst du den Wohnteil. Vom Hofweg gelangst du durch die Stube in die Tenne und über eine Holztreppe zur Schlafkammer mit Vorratstruhe.

Auch derselbe Hoftyp kann mehrfach auf einer Insel stehen. Jeder Bauplatz erhält aus Seed und Lage seine Stalllänge, Fensterteilung, Dachdeckung und Fassung. Du findest etwa einen kreidehellen Hof mit ockergelber Scheune oder eine Lärchenfassade mit salbeigrünem Täfer. Manche Höfe haben eine Heugaube, andere einen seitlichen Holzschopf. Auf Inseln mit verstreuten oder dicht erschlossenen Fundorten sucht der Generator trockene, sanft geneigte Flächen mit Anschluss an einen Weg. Die Anzahl hängt vom verfügbaren Platz ab.

Auf **Oval, 768 × 768** hat `alpen:Appenzellerland 3~reich` drei Kreuzfirsthöfe und zwei Heidenhäuser. Mit `~normal` entstehen zwei Kreuzfirsthöfe und ein Heidenhaus. Bei dichter Besiedlung findest du den ersten Kreuzfirsthof bei **82 / 43 / 131** (X / Y / Z), das erste Heidenhaus bei **−63 / 48 / 142**. Die Inselkarte und die Wegweiser nummerieren weitere Ziele desselben Namens. [Hofszene mit wählbarem Exemplar](../scenes/appenzellerhoefe.ts)

| Kreuzfirsthof | Heidenhaus |
|---|---|
| ![Wohngiebel mit Reihenfenstern und quer angebauter Scheune](szenenbilder/appenzellerhoefe/kreuzfirsthof.webp) | ![Lange Trauffront des Heidenhauses unter gemeinsamem Dach](szenenbilder/appenzellerhoefe/heidenhaus.webp) |
| ![Fensterwagen und bemalte Täferfelder aus der Nähe](szenenbilder/appenzellerhoefe/fensterwagen.webp) | ![Gedeckter Tisch in der Stube](szenenbilder/appenzellerhoefe/stube.webp) |

Auf derselben Insel trägt Heidenhaus 2 ein silbergraues Schindeldach mit Heugaube. Heidenhaus 3 hat ein rotes Ziegeldach und einen seitlichen Holzschopf. [Heidenhaus 3 mit Holzschopf](szenenbilder/appenzellerhoefe/heidenhaus-holzschopf.webp)

![Benachbarte Appenzeller Höfe auf den Mähwiesen der Insel Appenzellerland 3](szenenbilder/appenzellerhoefe/hofgruppe.webp)

Weiter oben am ausgeschilderten Gipfelweg liegt die **Almhütte am Wanderweg**. Der Seed wählt zwischen einer niedrigen Traufhütte, einer Giebelstube und einer Hütte mit vorspringendem Schopf. Unter der Traufe lagern gespaltene Holzscheite. Kleine Sprossenfenster mit grünen Läden lassen Licht in den Raum mit Herd und gedecktem Tisch. Für die Wanderhütten wähle **Oval, 768 × 768** und `alpen:Graubünden-0~reich` oder `alpen:Graubünden-3~reich`. [Wanderweg-Szene](../scenes/wanderweg.ts)

| Giebelschopf am Wanderweg | Traufhütte am Wanderweg |
|---|---|
| ![Wanderhütte mit zurückgesetztem Giebel und eigenem Schopfdach](szenenbilder/almhuette/wander-giebelschopf.webp) | ![Breite Traufseite mit kleinen grünen Fensterläden](szenenbilder/almhuette/wander-traufhuette.webp) |

Die **Kleine Almhütte** hat dieselben regionalen Bauformen. Abmessungen, Herdplatz, Vordach und Eingangstor können wechseln. Bei **125 / 140 / 34** auf `alpen:Kleine Almhütte 69~reich` (**Oval, 512 × 512**) führt die Treppe zur Fundtruhe mit Bernsteinaprikosen. [Kleine Almhütte von außen](szenenbilder/almhuette/3/huette.webp) · [Blick in die Stube](szenenbilder/almhuette/3/fund.webp) · [Begehbare Prüfszene](../scenes/almhuette.ts)

## Mit der Bahn durch die Insel

Ab Generator 86 sucht die U-Bahn neben Wanderwegen und Ausflugszielen auch trockenes Land für Halte in bisher unerschlossenen Inselteilen. Der Mindestabstand zwischen regulären Stationen richtet sich nach der Inselgröße. Er beträgt auf einer 512er-Insel 128 Meter, auf einer 1.536er-Insel 140 Meter und auf einer 10.000er-Insel 357 Meter. An Kreuzungen können Umsteigebahnhöfe näher beieinanderliegen. Zwischen zwei Halten fährt der Zug mindestens acht Sekunden.

Ab Generator 88 gibt die Höhe der Bahnsteige, Kreuzungen und Meeresquerungen den Verlauf der Gleise vor. Auf freier Strecke berücksichtigt die Planung das Gelände bis zu 160 Meter in jeder Fahrtrichtung. So kann der Zug eine Senke auf einem hohen Viadukt überspannen und auf ähnlicher Höhe in den Gegenhang einfahren. Wo die festen Anschlüsse es zulassen, strebt die Bahn höchstens einen Meter Höhenänderung auf 24 Meter Fahrt an. Zwischen den Pfeilern kannst du unter der Bahn hindurchgehen.

Es gibt auch reine Tunnel- und Freiluftstrecken. Unter einem Berg können zwei hoch gelegene Tunnelbahnhöfe direkt miteinander verbunden sein, wenn genug Fels über dem Zug bleibt. Die Prüfszene zeigt die U1 auf der ovalen 512er-Stadtinsel mit Seed `Auengleis10~wild` und Generator 86. [Prüfszene für die Viaduktfahrt](../scenes/ubahn-viadukt.ts)

![Ein Dreiwagenzug auf dem Viadukt über begehbarem Gelände](szenenbilder/ubahn-viadukt/viaduktfahrt.webp)

Auf dem Kreidebruch-Archipel `Bergbogen~wild` (3.072 × 3.072) fährt die U3 von Westwarte Richtung Nordkap über 331 Meter offenes Wasser. Zwischen Nordkap und Osthöhe liegen die beiden oberirdischen Bahnsteige 336 Meter auseinander. Die Gleise führen gerade durch einen 240 Meter langen Felskern und kommen vor der nächsten Station wieder ans Tageslicht. [Prüfszene für die Meerenge](../scenes/ubahn-meerenge.ts)

![Ein Zug der U3 fährt auf Pfeilern über die Meerenge zwischen den Kreidefelsen](szenenbilder/ubahn-meerenge/meerenge.webp)

Eigenständige Eingänge liegen mindestens 64 Meter auseinander. Rücken die Bahnsteige eines Umstiegs näher zusammen, können sie sich einen Straßenzugang teilen. Am Hang reicht das Mauerwerk unter freiliegenden Treppen bis zum Gelände. An der Steinbockwarte im Alpenarchipel teilen sich U2 und U3 einen Eingang. Aus dem passenden Zug steigt man auf den gemeinsamen Bahnsteig und erreicht das Anschlussgleis direkt gegenüber. Weitere Bahnsteige und der Ausgang sind über eine Treppe mit dem Verbindungsgang erreichbar. [Prüfszene für den Umstieg](../scenes/ubahn-umstieg.ts)

| Zugang von der Straße | Gemeinsamer Bahnsteig | Fahrplan im Wagen |
| --- | --- | --- |
| ![Liniennummern über dem gemeinsamen Eingang](szenenbilder/ubahn-umstieg/eingang.webp) | ![Anschluss direkt gegenüber auf dem Mittelbahnsteig](szenenbilder/ubahn-umstieg/bahnsteig.webp) | ![Wagenmonitor mit Anschlusslinien für die kommenden Halte](szenenbilder/ubahn-umstieg/wagenmonitor.webp) |

Ab Generator 90 führen Fußwege bis zu den öffentlichen U-Bahn-Eingängen. Wegweiser und Inselkarte (**F6**) führen die Stationen als „U-Bahn · Stationsname“. Ein gemeinsamer Umstiegseingang bekommt einen gemeinsamen Zubringer. Wo der Bootssteg zu Fuß nicht erreichbar ist, zeigt ein örtlicher Weg zum Bahnhof. An schmalen Ufern oder steilen Hängen kann dieser Weg seitlich zum Eingang führen. Auf `Auengleis10~wild` führen die Schilder vom Bootssteg bis zur Station Nordufer.

Ab Generator 91 halten Gleise und Bahnbauten den Bootssteg samt Fahrrinne frei. Zwischen den Bahnhofseingängen und den Wanderwegen bleibt auch bei längeren Zugängen Platz für benachbarte Gebäude und ihre Treppen. Der Fußweg zur Station führt auf `Stadtbahn85~wild` direkt auf den Außenbahnsteig. Wasserquerungen verlaufen unter dem Gewässergrund oder auf Viadukten mit Durchfahrtshöhe. Wo eine offene Trasse einen Wanderweg kreuzt, trägt ein Viadukt das Gleis über den Weg. Reicht der Platz für die Auffahrt nicht, kann die Bahn den Weg im Tunnel unterqueren.

Ab Generator 93 kannst du auf der Startlichtung Leuchterz und Braunkohle abbauen, auch wenn die U-Bahn die Lichtung kreuzt. Die Züge fahren dann unter den Vorkommen hindurch oder auf einer Brücke darüber. Bahnhöfe, Treppenzugänge und Pfeiler liegen außerhalb der Lichtung.

### An einer Linienkreuzung umsteigen

Auf Inseln ab Generator 95 halten beide Linien an ihren Kreuzungen. Der Monitor im Wagen zeigt die Anschlüsse. Beim Halt nennt die Anzeige neben **R** die Linien, in die du umsteigen kannst.

1. Öffnet der Zug beide Seiten, achte auf den Hinweis neben **R**. Steht dort etwa „Für U2 umdrehen“, schau zur anderen Tür. Bei „U2 direkt gegenüber“ steigst du mit **R** auf den gemeinsamen Bahnsteig aus und gehst zur anderen Kante.
2. Kreuzen sich die Gleise auf verschiedenen Ebenen, folge dem farbigen Schild „Umstieg“ zur Treppe. Bei versetzten Bahnsteigen führt ein Messingstreifen im Boden durch den Verbindungsgang. Auf **F6** erkennst du reine Umsteigebahnhöfe am Hinweis „Kein Straßenzugang“.
3. Wähle die Bahnsteigseite nach Gleisnummer und nächstem Halt. Die Anzeige an der Bahnsteigkante funktioniert schon vor der Einfahrt. Steige an der geöffneten Tür mit **R** ein.

Auf der Stadtinsel `urban:Kiesel` (3.072 × 3.072, organisch) treffen sich U1 und U3 am **Nordrücken** und am **Südkamm**. Am Nordrücken führt die Treppe von der U1 vier Läufe hinunter zur Ringlinie. Durch den Durchgang am Fuß der Treppe erreichst du Gleis 2 der U3 in Richtung Nordbucht. [Prüfszene für die Kreuzung](../scenes/ubahn-kreuzung.ts)

| Von der U1 zur Ringlinie | Durchgang zu Gleis 2 | Anschlusszug der U3 |
| --- | --- | --- |
| ![Violettes U3-Schild über dem Treppenabgang](szenenbilder/ubahn-kreuzung/abgang.webp) | ![Gleisnummer und Richtung am Ende des Durchgangs](szenenbilder/ubahn-kreuzung/durchgang.webp) | ![Offene Türen der Ringlinie und Wegweiser zurück zur U1](szenenbilder/ubahn-kreuzung/anschluss.webp) |

An der **Nordhöhe** derselben Insel kommst du von der U1 zur U2. Geh die Treppe hoch, bis am Zwischenpodest das rosa U2-Schild erscheint. Biege dort rechts ab. Folge dem Messingstreifen um die nächste Ecke und geh am Schild „Gleise 1 und 2“ nach unten. An Verzweigungen zeigt jede Liniennummer einen eigenen Pfeil.

| Abzweig auf dem Zwischenpodest | Markierung im Verbindungsgang | Treppe zur U2 |
| --- | --- | --- |
| ![Rosa U2-Schild mit Pfeil nach rechts](szenenbilder/ubahn-verbindung/abzweig.webp) | ![Messingstreifen und Wegweiser an der Biegung](szenenbilder/ubahn-verbindung/gang.webp) | ![Abgang zu den beiden Gleisen der Ost-West-Linie](szenenbilder/ubahn-verbindung/gleise.webp) |

Im **Smaragdtal** (`smaragdtal:Station strip~normal`, 6.144 × 6.144, I-Insel) liegen zwei Abzweige nur zwei Blöcke auseinander. Von der U1 kommend nimmst du den ersten Gang links zur U2. Zur U3 gehst du noch zwei Schritte weiter und dann rechts. Aus Richtung U2 liegt die U3 links und die U1 rechts.

| Vom Treppenabsatz der U1 | Aus dem Gang der U2 |
| --- | --- |
| ![Links zur U2, rechts zur U3](szenenbilder/ubahn-abzweig/absatz.webp) | ![Links zur U3, rechts zur Treppe der U1](szenenbilder/ubahn-abzweig/gabelung.webp) |

## Mit der Seilbahn auf den Gipfel

Ab Generator 87 können Berginseln bis zu drei Seilbahnen zu verschiedenen Gipfeln bekommen. Die Planung sucht im Tal einen trockenen Einstieg und oben einen Standort, von dem der Gipfel zu Fuß erreichbar ist. Wanderwege, Bauten und der Durchhang beider Seilstränge bestimmen mit, wo die Stationen und Stützen stehen. Auf der Inselkarte ist jede Strecke gelb eingezeichnet, mit einem Kreis an der Talstation und einem Dreieck an der Bergstation.

Vier Gondeln pro Strecke fahren im Umlauf. Ein Strang führt bergauf, der andere bergab. In den Stationen verbinden Umlenkrollen beide Stränge. Jede Gondel hält acht Sekunden. Geh auf den Bahnsteig mit der Messingkante und drücke **R**, wenn die Anzeige den Einstieg anbietet. Beim Halt steigst du mit **R** aus. Die gelben Gondeln haben dunkle Scheiben und gebogene Hänger. Die roten Kabinen tragen silberne Fachwerkaufhängungen. [Prüfszene für die Gipfelseilbahn](../scenes/gipfelseilbahn.ts)

Auf der ovalen Alpeninsel `Hochgrat~wild` (1.024 × 1.024) bringt dich die Bahn zum Schattengrat von 57 auf 256 Meter. Der Fußweg führt weiter zum 278 Meter hohen Gipfel. Auf dem Kreidebruch-Archipel `Bergbogen~wild` (3.072 × 3.072) fahren drei eigenständige Bahnen. Die Bergstation am Steinbockgrat liegt auf 395 Metern.

| Begegnung am Schattengrat | Umlenkrolle am Steinbockgrat |
| --- | --- |
| ![Zwei gelbe Gondeln begegnen sich neben einer Stütze, die beide Seilstränge trägt](szenenbilder/gipfelseilbahn/schattengrat.webp) | ![Eine rote Gondel wechselt unter der Umlenkrolle auf den Rückstrang](szenenbilder/gipfelseilbahn/umlenkung.webp) |

## Mit der Rakete zum Mond

Auf rund 28 Prozent der neu erzeugten Inseln führt ein heller Seitensteg vom Bootsanleger zu einer **Raketenstation**. Auf der Inselkarte und der Minimap erkennst du sie an einer korallroten Rakete. Geh bis zur gestreiften Fläche vor der Rakete und drücke **T**. Beim ersten Besuch steht im Flugplan **Unbekannter Mond**. Mit **Starten** entdeckst du das Ziel.

| Seitensteg am Bootsanleger | Nach der Landung im Prismenhain |
| --- | --- |
| ![Heller Seitensteg zwischen dem Bootsanleger und der Startplattform](szenenbilder/mondreise/seitensteg.webp) | ![Rot-weiße Rakete vor violetten Kristallen und einem blauen Planeten](szenenbilder/mondreise/ankunft.webp) |

Der erste Flug im Inselnetz entdeckt immer einen neuen Mond. Sind bereits Monde mit freien Plätzen bekannt, führt ein Erstflug mit 45 Prozent Wahrscheinlichkeit zu einem davon und mit 55 Prozent zu einem neuen. **Jede Raketenstation behält danach ihr Ziel.** Du siehst bei späteren Flügen den Namen, das Biom und die Belegung. Ein volles Ziel bleibt im Plan und ist mit **Belegt** markiert.

Auf dem Mond führt dich der Richtungspfeil zur **Raumstation** in der Mitte. Öffne dort mit **T** den **Rückflug**. Du kannst jede Insel wählen, deren Raketenstation diesen Mond schon angeflogen hat. Das gilt auch für Verbindungen, die Mitspieler entdeckt haben. So kann ein Mond zwei weit voneinander entfernte Inseln verbinden. Die Routen bleiben nach einem Neustart erhalten. Auf der Seekarte erscheinen nur Inseln.

| Abflug an der Küste | Im Orbit | Landeanflug im Eis |
| --- | --- | --- |
| ![Triebwerksstrahl und Rauch über der Startrampe am Meer](szenenbilder/mondreise/abflug.webp) | ![Die Rakete zieht vor einem blauen Planeten durch den Sternenhimmel](szenenbilder/mondreise/orbit.webp) | ![Die Rakete bremst über der beleuchteten Plattform zwischen Eisnadeln](szenenbilder/mondreise/landung.webp) |

Der Flug dauert gut 16 Sekunden. Braucht das Gelände länger zum Laden, bleibt die Rakete bis dahin im Orbit. Die **Leertaste** überspringt die Kamerafahrt. Bei aktivierter Bewegungseinschränkung im System verkürzt das Spiel den Flug automatisch.

### Die fünf Mondbiome

Kratermeer, Eisnadeln, Glutgräben, Prismenhain und Rostplateaus gibt es ausschließlich auf Monden. Inseln behalten ihre eigenen Biome, auch wenn sie eine Raketenstation haben. Auf dem Mond steht die Raumstation im Zentrum. Inselhäfen, Schiffe, Städte, Wälder und das U-Bahn-Netz bleiben auf der Erde.

Jeder Mond hat **ein Biom** und eine Fläche von 512 × 512 Blöcken. Mit **M** oder **F6** öffnest du die Mondkarte. Der Seed bestimmt das Relief, die Anordnung der Kuppeln und Solarfelder, die Höhe des Kontrollturms und die Farbstreifen. Auf dem Dach steht je nach Station ein Antennenmast oder eine Empfangsschüssel. Die rot-weiße Rakete steht immer auf der zentralen Plattform. Die Station und der Startkorridor sind geschützt. Außerhalb kannst du Gestein abbauen und selbst bauen.

| Kratermeer | Eisnadeln |
| --- | --- |
| ![Raumstation mit Empfangsschüssel vor hellen Kraterrändern und dunklen Becken](szenenbilder/mondreise/kratermeer.webp) | ![Die Raumstation liegt zwischen Spitzen aus Reifglas und Eis](szenenbilder/mondreise/eisnadeln.webp) |
| Helle Schutthänge umgeben dunkle Schieferbecken und überlappende Einschlagkrater. | Aus verschneiten Senken ragen schmale Grate aus Eis und Reifglas. |

| Glutgräben | Prismenhain | Rostplateaus |
| --- | --- | --- |
| ![Dunkle Basaltebene mit rot durchzogenen Gräben](szenenbilder/mondreise/glutgraeben.webp) | ![Amethystpfeiler mit hellen Spitzen rings um Solarpaneele und Kontrollturm](szenenbilder/mondreise/prismenhain.webp) | ![Rostrote Tafelberge mit steilen Stufen](szenenbilder/mondreise/rostplateaus.webp) |
| In tiefen Rissen zwischen Basalt und Obsidian liegt orangefarbenes Glutgestein. | Violette Amethystpfeiler mit Quarzspitzen stehen zwischen blauen Schieferflächen. | Terrassen aus rostrotem Gestein, Ton und rotem Sand führen auf hohe Tafelberge. |

### Springen mit weniger Schwerkraft

Auf allen Monden zieht die Schwerkraft nur mit 30 Prozent der Stärke, die du von den Inseln kennst. Ein Sprung trägt dich knapp vier Blöcke hoch statt gut einen und dauert rund zwei Sekunden. Mauern mit drei Blöcken Höhe springst du direkt hinauf. Aus der Höhe sinkst du langsamer zu Boden. Auch lose Blöcke fallen gemächlicher, und die Splitter beim Abbauen fliegen in weiteren Bögen. Der Gleitschirm bleibt auf Monden geschlossen, denn dort gibt es keine Luft, die ihn trägt.

### Fundorte auf den Monden

Auf jedem neuen Mond stehen sechs Fundorte aus vier Entwürfen, die es nur in seinem Biom gibt. Einer davon ist ein Wahrzeichen in höchstens 150 Blöcken Entfernung von der Raumstation. Der kleinste Entwurf kommt dreimal vor, jedes Mal in anderer Form. Fast alle Fundorte haben eine Truhe. Zwei Geschichten ziehen sich durch alle Monde: Die **Stillen** hatten keine Stimme und hinterließen auf jedem Mond einen anderen Sinn. Die Expedition der Rakete **Wanderstern** mit Ilva Sorn, Tamo Reck, Nele Ambros und Jorin Falk kam viel später und hat überall etwas stehen lassen.

#### Kratermeer, das Ohr

| Das Ohr der Stille | Wrack der Wanderstern |
| --- | --- |
| ![Drei helle Rippen treffen sich über einer runden Stufenschale, dahinter stehen die Erde und die Rakete der Station](szenenbilder/mondfundorte/ohr-der-stille.webp) | ![Die zerbrochene rot-weiße Rakete liegt unter der Erde, zwischen Bug und Heck klafft die Bruchstelle](szenenbilder/mondfundorte/wanderstern-wrack.webp) |
| Fünf Terrassen führen in einen Krater hinab. Über der Mitte hängt an Ketten ein leuchtender Empfängerstein, unter der Bühne liegt eine verborgene Kammer mit Klangschalen. | Vom Eingang blickst du durch die Bruchstelle. Auf der einen Seite liegt der Frachtraum, auf der anderen das Cockpit. Oben auf dem Rumpf wartet ein Liegestuhl mit Blick zur Erde. |

| Heimwehgarten | Messpunkt der Wanderstern |
| --- | --- |
| ![Unter der Glaskuppel steht eine Birke mit Laternen an den Ästen zwischen Beeten, Sitzplätzen und einem Teich](szenenbilder/mondfundorte/heimwehgarten.webp) | ![Mondwagen mit großen dunklen Rädern und runder Antennenschüssel neben Probenkisten und einer Fahne](szenenbilder/mondfundorte/messpunkt.webp) |
| Hinter der Luftschleuse wächst unter Glas ein Baum von zu Hause, dazu Gras, Beete und ein kleiner Teich. | Dreimal je Mond: ein Mondwagen, ein Seismometer und ein Bohrgerät. Fußspuren und eine schiefe Fahne weisen den Weg. |

#### Eisnadeln, das Gedächtnis

| Archiv der gefrorenen Stimmen | Tiefenbohrung Sorn |
| --- | --- |
| ![Eine dunkle gerippte Eisnadel mit leuchtenden Spuren in den Wänden ragt neben der Erde auf](szenenbilder/mondfundorte/stimmenarchiv.webp) | ![Blick vom Treppenabsatz auf einen See unter dem Eis, an dessen Grund ein heller Wal liegt](szenenbilder/mondfundorte/tiefenbohrung.webp) |
| In den Wänden des rund 80 Blöcke hohen Turms leuchten eingefrorene Stimmen wie Tonspuren. Eine Wendeltreppe führt zu vier Balkonen. | Unter dem Bohrturm geht es 35 Blöcke tief durch die Schichten des Eises. Am Grund des Sees leuchtet ein Sternwal. |

| Die Windharfe | Biwak im Reif |
| --- | --- |
| ![Eine dunkle Harfe mit violetten Lichtsaiten steht auf einer runden Bühne, davor Klangschalen](szenenbilder/mondfundorte/windharfe.webp) | ![Eine eingesunkene Landekapsel mit verkohltem Hitzeschild, daneben ein rot-weißer Fallschirm](szenenbilder/mondfundorte/reifbiwak.webp) |
| Die über 30 Blöcke hohe Harfe hat acht Saiten aus Licht. Die Klangschalen auf der Bühne kannst du anschlagen. | Dreimal je Mond: ein geflicktes Schneehaus, eine Landekapsel mit Fallschirm und eine ausgehöhlte Eisnadel. |

#### Glutgräben, die Hand

| Die Schmiede über dem Riss | Wärmefänger |
| --- | --- |
| ![Zwei riesige Steinhände halten an Ketten eine runde Werkstatt über einer glühenden Spalte](szenenbilder/mondfundorte/risschmiede.webp) | ![Gerippte Turbinenhalle mit beleuchteter Tür zwischen rot-weißen Kühltürmen](szenenbilder/mondfundorte/waermefaenger.webp) |
| Zwei Steinhände halten die Werkstatt an Ketten über der Glut. Eine Treppe führt hinab zur Galerie. Wer tiefer fällt, klettert an Leitern zurück. | Dicke Rohre holen Wärme aus einem Bohrschacht. In der geflickten Halle stehen Kessel, Turbine und Tamo Recks Messgeräte, darüber liegt der Leitstand. |

| Garten aus Glas | Gluthüter |
| --- | --- |
| ![Haushohe türkise Glasblume mit violetten Spitzen, daneben eine Glastulpe vor der Erde](szenenbilder/mondfundorte/glasgarten.webp) | ![Eine riesige offene Steinhand hinter einem kleinen Feuer, daneben die Erde](szenenbilder/mondfundorte/gluthueter.webp) |
| Haushohe Blumen aus glattem Glas stehen um einen Pavillon, in dem der Ofen noch brennt. Jede Blüte hat ein warmes Licht im Herzen. | Dreimal je Mond: eine kniende Figur, ein bis zu den Wangen versunkener Kopf und eine einzelne offene Hand. Alle wärmen sich an einem Feuer im Boden. |

#### Prismenhain, das Auge

| Das Auge im Hain | Haus in der Geode |
| --- | --- |
| ![Ein gepflasterter Weg führt zwischen farbigen Kristallen auf ein hohes Auge mit leuchtenden Wimpern zu](szenenbilder/mondfundorte/auge-im-hain.webp) | ![In einer aufgebrochenen Geode mit blauem Band und hellen Kristallen steht eine Holzfront mit Treppe](szenenbilder/mondfundorte/geodenhaus.webp) |
| Aus der Linse fällt ein Lichtstrahl auf ein Prisma und teilt sich in sieben Farben. Die Kammer dahinter zeigt wie eine Lochkamera die Erde auf dem Kopf. | In der größeren Hälfte wohnte Jorin Falk mit Stube, Gesteinssammlung und Schlafboden. Die kleinere ist ein warmes Bad. |

| Das Labyrinth der Spiegel | Klangprisma |
| --- | --- |
| ![Außenwand des Labyrinths aus gerahmten hellblauen Spiegeln, dahinter eine goldene Lichtsäule](szenenbilder/mondfundorte/spiegellabyrinth.webp) | ![Hohe goldfarbene Kristalle mit leuchtenden Spitzen umgeben ein dunkles Ei mit einem Riss aus Licht](szenenbilder/mondfundorte/klangprisma.webp) |
| Der Weg zur Mitte ist auf jedem Mond ein anderer. Vom Turm neben dem Tor sieht alles ganz einfach aus. | Dreimal je Mond: eine Stimmgabel, ein schwebender Obelisk und ein Kristallnest, jedes Mal mit drei Klangschalen. |

#### Rostplateaus, das Herz

| Das Gerippe des Sternwals | Die Planetenuhr |
| --- | --- |
| ![Das helle Gerippe eines Wals mit Schädel, Rippen und Rückenkamm liegt vor roten Felswänden](szenenbilder/mondfundorte/sternwal.webp) | ![Eine kleine Erde aus Blöcken schwebt vor der echten Erde, darüber leuchtet die Sonne der Planetenuhr](szenenbilder/mondfundorte/planetenuhr.webp) |
| Der Weg führt durch das Maul in ein Schiff aus Rippen. Über einem Altar hängt dort das leuchtende Herz der Stillen. | Vier Planeten kreisen um eine hohe Spindel. Darunter greifen in der Räderkammer zwei große Zahnräder ineinander. |

| Erzkriecher | Rostbogen |
| --- | --- |
| ![Eine weiße Bergbaumaschine auf Raupenketten streckt ihre Fräswalze über eine Felskante](szenenbilder/mondfundorte/erzkriecher.webp) | ![Ein Windbogen aus geschichtetem Fels mit hellen Zeichen, davor ein kleiner Opferplatz](szenenbilder/mondfundorte/rostbogen.webp) |
| Die aufgegebene Maschine hängt über einer Abbruchkante. Von der Heckrampe kommst du bis in die Fahrerkabine und auf den Steg des Auslegers. | Dreimal je Mond: ein Windbogen, ein Pilzfelsen und ein Wackelstein. Davor liegt ein Opferplatz mit Klangschale und Truhe. |

Farben, Materialien, Schäden und Grundrisse wechseln mit dem Seed. Beim Platzieren sucht der Generator für jeden Entwurf passendes Gelände, das du von der Station aus zu Fuß erreichst. Auf sehr zerklüfteten Rostplateaus bleibt selten ein Fundort übrig, für den du klettern, bauen oder graben musst. Monde aus älteren Spielständen bleiben leer. [Prüfszene für alle Fundorte](../scenes/mondfundorte.ts) · [Aufnahmen nachstellen](werkstatt.md#szenenwerkstatt)

Für eine Testinsel mit garantierter Raketenstation kannst du ab Generator 96 die Seed-Endung `~rakete` verwenden, etwa `Himmelsbrücke~rakete`. Der Zusatz lässt das Relief unverändert. [Prüfszene für alle fünf Monde](../scenes/mondreise.ts) · [Aufnahmen nachstellen](werkstatt.md#szenenwerkstatt)

## Zwischen Inseln reisen

Jede Insel hat einen unzerstörbaren Bootssteg an der Südküste. Im Einzel- und Mehrspieler zeigt der Richtungspfeil zum Anleger. Drücke dort **T**, um die Weltkarte zu öffnen. Verschiebe die Karte durch Ziehen oder mit den Pfeiltasten und zoome mit dem Mausrad oder **+/−**. **Gesamtes Netz** zeigt die bereits entdeckten Inseln und ihre Verbindungen. **Aktuelle Insel** bringt dich zurück zum Anleger. Jede bekannte Insel innerhalb des äußeren Kreises von 660 Metern ist direkt per Klick oder über **Ablegen** in der Liste erreichbar. Weiter entfernte Ziele erreichst du über Zwischenstopps.

Klicke auf das Meer, um einen Kurs in Grad zu wählen. Die Karte zeichnet ab der aktuellen Insel eine gestrichelte Kurslinie und einen 440 Meter breiten Suchstreifen. Bestätige die Abfahrt mit **Erkunden**. Auf der Suchfahrt hebt sich die Kamera und schwenkt über den Horizont. Die Fundchance liegt bei 65 Prozent. Bei Erfolg erscheint eine neue Survival-Insel an einem freien Ort im Streifen. Jede Insel innerhalb der Bootsreichweite von 660 Metern gehört danach zu den direkten Zielen. Bei einer erfolglosen Fahrt kehrst du zum Ausgangssteg zurück. Auf der Anfahrt gibt der Dunst die Küste frei, und die Kamera richtet sich auf die Silhouette der Insel. Die Überfahrt dauert je nach Entfernung 30 bis 90 Sekunden. Mit **Überfahrt überspringen** geht es direkt weiter, sobald der Bootssteg geladen ist.

An manchen Küsten liegt die **RMS Titanic** am Ozeankai. Stell dich im Ruderhaus auf der Kommandobrücke hinter das Steuerrad und drücke **T**. Die Seekarte öffnet sich mit der Reichweite des Dampfers: 2.400 Meter statt 660. Direkt erreichbar sind alle bekannten Ozeanhäfen in diesem Umkreis. Zwei Häfen, die eine Entdeckungsfahrt verbunden hat, bleiben auch über größere Entfernung direkte Ziele. Für einen Kurs ins offene Meer zeichnet die Karte einen 840 Meter breiten Suchstreifen zwischen 1.200 und 2.300 Metern voraus. Eine Fahrt mit dem Dampfer findet immer Land. Ist der Streifen belegt, fährt sie auf demselben Kurs weiter, bis ein Platz frei ist. Die neue Insel ist ein Ozeanhafen mit mindestens 512 × 512 Blöcken. Dort liegt der Dampfer wieder am Kai, und du kommst im Ruderhaus an. Der Abfahrtshafen bleibt als Ozeanhafen im Netz und ist auf demselben Weg wieder erreichbar. Beim Ablegen ertönt die Dampfpfeife, und die Kamera steigt hinter die Brücke. Der Dampfer löst sich vom Kai, nimmt Fahrt auf und dreht auf die offene See. Auf See umrundet ihn die Kamera, und am Ziel läuft er ein, legt an und nimmt dich wieder im Ruderhaus auf. [Ablegen, Überfahrt und Einlaufen](#rms-titanic-am-ozeankai)

Der Seed bestimmt Landfläche, Küstenform und den Bootssteg. Jede Insel hat einen Hafen mit eigener Plattformform und wechselnden Materialien. Am Zugang stehen Rundbögen, Giebeltore, Tore mit Doppelbalken, Arkaden oder Wachtürme. Manche Anleger tragen Möwen oder Laternenfiguren auf Sockeln. Der Anlegebereich und die Fahrrinne sind vor Bebauung geschützt. Die Durchgänge lassen Platz über den Spielfiguren, und am Spawn bleibt der Deckbereich nach oben frei.

Der Generator wählt aus 503 Entwürfen für Bauwerke und natürliche Fundorte. Er kann eine Insel unberührt lassen, einen einzelnen Fundort platzieren, mehrere Fundorte verstreuen oder weite Teile erschließen. Auf einer unberührten Insel bleibt der Bootssteg als Zugang erhalten. Starte am Steg eine Expedition oder wähle beim Zurücksetzen in der **Inselverwaltung** die gewünschte **Fundortdichte**. Die Seed-Endungen `~wild`, `~vereinzelt`, `~normal` und `~reich` funktionieren auch beim direkten Erstellen einer Welt. [Fundorte nach Landschaft](prefab-katalog.md) · [Baupläne im Quellcode](../src/world/prefabs/island/definitions)

Ab Generator 94 zählt bei der Auswahl zuerst die Bauart. So haben auf einem Feld ein Brunnen und ein Außenposten dieselbe Chance, obwohl es viel mehr Außenposten gibt. Bei den verstreuten Fundorten kommt jeder Entwurf höchstens einmal pro Insel vor. Die Suche bevorzugt zunächst unterschiedliche Bauarten. Wo das Gelände wenig Platz lässt, können später andere Varianten derselben Bauart hinzukommen. Stadtquartiere, Brücken und zusammengehörige Bergbauernhöfe folgen ihren eigenen Plänen.

Am Ufer kannst du zum Beispiel den Ladekran mit einer Kiste über dem Wasser, einen Hochsitz oder eine gedeckte Bootshalle finden. In den Bergen liegen die Stufen vor den Türen auf der jeweiligen Geländehöhe. Auf der Talseite tragen Steinpfeiler und zurückgesetzte Wände die höheren Häuser. Die [Bildsammlung zu den regionalen Bauformen](prefab-toolkit.md#regionale-bauformen) zeigt die Unterschiede.

Küstenbiome reservieren bis zur Hälfte der gewöhnlichen Plätze für Flachwasser und Riffe, die übrigen Biome rund ein Drittel. Besondere Tauchplätze kommen in passenden Meeren und Seen hinzu. Bei **Einzelner Fundort** haben regionale Bauten Vorrang. Zufallsstädte und zusätzliche Gipfelziele fallen dort ebenso wie bei **Unberührt** weg. Einen ausdrücklich gewählten Dampferhafen kannst du weiterhin ansteuern.

Die 50 Außenposten haben jeweils einen eigenen Grundriss, eine Geschichte und passenden Proviant. Am schmalen Lesetor steht der Stuhl neben dem Bücherregal, der Wurzelrat versammelt die Familien um einen freien Durchgang und im Sennhof kannst du dich unter dem Schieferdach ausruhen. Die Lauben stehen am Hang auf Balken. Beide Wegenden schließen mit Stufen ans Gelände an, soweit der Hang es zulässt.

Am Ufer kannst du den Zahnwall vom Land aus begehen, an Pfahlhäusern und Signalbaken aus dem Wasser aufsteigen und von den Warten über die Küste schauen. Unter Wasser führen geflutete Bögen in die Ruinen. Zwischen den Pfählen versunkener Anleger bleibt Platz zum Schwimmen. Die Form der Wracks reicht vom geborstenen Rumpf bis zum gekenterten Boot mit Luftblase. [Ansichten der Fundorte](prefab-katalog.md#feldstudie)

In den Flutgärten kannst du zu Perlenhöfen tauchen. Auf Windnadeln und im Nordwerk führen Ausflüge zu Wetterwarten und Speichern. Im Dämmerhain wachsen Glutsporlinge zwischen alten Pfaden, in der Wurzelwildnis führen Holzstufen zu erhöhten Plattformen. Die 13 neuen Biome bringen regionale Nahrung, Materialien und Bauweisen mit. Sonnenlinsen, Perlennester und Kobaltfahnen lassen sich von Hand bergen. Aus den Funden entstehen an der Werkbank neue Linsen, Flutmosaik und Sturmkupferblech. [Expeditionsszene](../scenes/expeditionsfund.ts)

Der **versunkene Perlenhof** in den Flutgärten hat zwei Tauchgänge als Zugänge und je nach Seed zwei bis vier Riffkammern. Eine Leuchtmuschel öffnet sich beim Benutzen und gibt ihre Perle beim Sammeln frei. Hinter dem Steintor im Bergungslager steht eine gefüllte Kiste. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `flutgarten:Expedition 0~reich`. [Perlenhof-Prüfszene](../scenes/perlenhof.ts)

In der **Hafermark** führt ein Wanderweg zum Wegbauernhof. In der Kornmühle kannst du Windkorn am Mahlstein zu Mehl verarbeiten. Mit Kohle bäckst du im Backhaus daraus einen Laib zum Aufstellen. Die Kornkammer und der Mühlenboden haben gefüllte Kisten. Die Seeds `hafermark:Expedition 0~reich` und `hafermark:Expedition 3~reich` zeigen unterschiedliche Hofgrößen auf einem **1.024 × 1.024** großen **Oval**. [Wegbauernhof-Prüfszene](../scenes/wegbauernhof.ts)

Im **Glaswerk der Basaltwüste** findest du je nach Seed drei bis fünf Werkstätten. In der Schmelzhalle öffnet der Glutablass den Kanal zum Auffangbecken. Von den Seitengängen siehst du die Lava durch klares oder kupferfarbenes Basaltsichtglas. Rohstofflager und Kühlkammer enthalten Material zum Bauen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `basaltwueste:Glaswerk 0~reich`. [Glaswerk-Prüfszene](../scenes/glaswerk.ts)

Der **Bogenmarkt der Kupfergärten** hat vier bis acht Ladenkammern und zwei Höfe. Die Mosaikgasse führt unter einer kupfergedeckten Kuppel hindurch. An der Handelswaage tauschst du Kupfer gegen Stoff, Sichtglas oder Laternen. Die Stoff- und Glashändler haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `kupferarkaden:Expedition 0~reich`. [Bogenmarkt-Prüfszene](../scenes/bogenmarkt.ts)

In der **Terrassenherberge** führen Treppen durch zwei bis vier gestaffelte Höfe. Teehalle und verglaster Pflanzengarten enthalten gefüllte Truhen. Am oberen Becken lässt sich der Quellstein ein- und ausschalten. Er lässt dort Dampf aufsteigen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `nebelterrassen:Expedition 0~reich`. [Terrassenherberge-Prüfszene](../scenes/terrassenherberge.ts)

Die **Reifgrat-Signalwacht** hat bis zu vier Messgeschosse und mehrere Schutzhütten. Oben in der verglasten Galerie zeigt das Wetterglas beim Benutzen das aktuelle Wetter, die Windstärke und den nächsten Wetterabschnitt. Vorratsraum und Messgalerie enthalten gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `reifgrat:Expedition 5~reich`. [Reifgrat-Prüfszene](../scenes/reifgratwarte.ts)

Im **Lichterhain des Dämmerhains** führt der Sporenweiser zur Saatkammer. Benutze ihn, um den leuchtenden Spuren an den Wurzelwegen zu folgen. Je nach Seed findest du zwei bis vier überdachte Lichtungen. Saatkammer und Pilzlaube haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `daemmerhain:Expedition 0~reich`. [Lichterhain-Prüfszene](../scenes/lichterhain.ts) · [Nachtfalterhaus im selben Biom](#nachtfalterhaus-der-dochtzählerin)

Die **Villa mit Mosaikhof** kann in verschiedenen Biomen stehen. In ihrem Säulenhof zeigt ein Bodenbild je nach Seed einen Reiher, einen Fisch oder ein Sonnenrad. Benutze einzelne Staubplatten, um die Farbe darunter freizulegen. Speisesaal und Archiv enthalten Fundtruhen. Die Beispiele `temperate:Mosaikhof 24~reich` und `mediterran:Mosaikhof 2~reich` nutzen **Oval** und **1.024 × 1.024 Blöcke**. [Mosaikvilla-Prüfszene](../scenes/mosaikvilla.ts)

Im **Eishaus der vier Krüge** in der Wüste weist eine kupferne Mondsichel zur Eiskammer. Die Wirtin oder der Wirt schläft in der offenen Loggia gegenüber der Schattenmauer. Dazwischen liegen zwei bis vier flache Gefrierbecken. Unter dem gefliesten Spitzbogen führt eine Treppe zur Reiflinse. Die Bewohner erzählen, wem die vier Schwestern das erste Eis brachten.

Benutze die Reiflinse, wenn die vier flachen Formen um ihren Sockel gefüllt sind. Das entstandene Eis kannst du mit der Spitzhacke ernten. Entspanne die Linse und bestücke sie für die nächste Ernte. Spitzhacke und vier Ersatzformen liegen in der Truhe hinter der Linse. Aus zwei Terrakotta und einem Keramikkrug entstehen an der Werkbank vier weitere Formen.

Beide Testinseln haben die Form **Oval** und messen **768 × 768 Blöcke**. Vom Bootssteg ist das Eishaus ausgeschildert. Die Koordinaten nennen den Mittelpunkt in der Reihenfolge X, Y, Z. [Prüfszene für Außenansicht, Schattenhof und Eiskammer](../scenes/eishaus.ts)

| Seed | Mittelpunkt | Bauform |
|---|---|---|
| `wueste:Vier Krüge 7~reich` | −57, 47, −88 | Flache Kuppel, vier Becken und Schattenmauer links |
| `wueste:Vier Krüge 21~reich` | 95, 48, 189 | Spitze Kuppel, zwei Becken und Schattenmauer rechts |

| Hof mit vier Becken | Hof mit zwei Becken |
|---|---|
| ![Flache Kuppel und langer Schattenhof unter der Mondsichel](szenenbilder/eishaus/vier-becken.webp) | ![Hohe Kuppel über zwei Becken, daneben die gestreifte Markise der Loggia](szenenbilder/eishaus/zwei-becken.webp) |
| **Gefüllte Formen vor der Ernte** | **Eis an der aktiven Linse** |
| ![Vier wassergefüllte Keramikformen rund um den Messingsockel](szenenbilder/eishaus/eisformen.webp) | ![Vier Eisblöcke um die leuchtende Reiflinse im Keller](szenenbilder/eishaus/eisernte.webp) |

Der **Salzsiederhof** hat vier bis sechs abgesenkte Becken und zwei unabhängige Zuläufe. Öffne einen Soleverteiler, um nur die zugehörige Rinne zu füllen. Vorrats- und Filterhütte haben gefüllte Truhen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `salzpfanne:Salzsieder 0~reich`. [Salzsiederhof-Prüfszene](../scenes/salzsiederhof.ts)

Das **Terrassenlager der Rotkante** hat zwei bis vier Felskammern mit farbigen Fenstern und zwei Fundtruhen. Bediene die Winde, um den Klappsteg über die Schlucht auszulegen. Eine Leiter führt vom Schluchtboden zurück zum Lager. Die Beispiele nutzen **Oval**, **1.024 × 1.024 Blöcke** und `tafelkrone:Rotkante 0~reich` oder `tafelkrone:Rotkante 5~reich`. [Rotkante-Prüfszene](../scenes/rotkante.ts)

In der **Weißen Leinwandstation** führt eine breite Treppe zu zwei bis vier Werkstätten unterhalb des Eingangs. Die Sonnensegelwinde zieht das Segel und den Vorhang zum Stoffarchiv ein. Dadurch fällt Licht auf den Zugang und die Fundtruhe wird erreichbar. Gefaltete und gespannte Leinwand lassen sich mit der Winde umschalten. Die Beispiele nutzen **Oval**, **1.024 × 1.024 Blöcke** und `gipsduenen:Segelhof 10~reich` oder `gipsduenen:Segelhof 13~reich`. [Leinwandstation-Prüfszene](../scenes/leinwandstation.ts)

Die **Gipfelwarte** kann in mehreren Biomen erscheinen. Ihre Beobachtungskuppel steht über einem Hof mit zwei bis vier Fachräumen. Bediene die Kuppelkurbel, um den Himmel über dem Teleskop freizugeben. In der Kartenstube und beim Instrument stehen gefüllte Fundtruhen. Die Beispiele nutzen **Oval**, **768 × 768 Blöcke** und `alpen:Himmelskuppel 34~reich` oder `marmorkarst:Himmelskuppel 5~reich`. [Gipfelwarte-Prüfszene](../scenes/gipfelwarte.ts)

Im **Klanghof am Mondsee** zeigen helle Platten im Bodenbild, welche zwei Klangschalen gestimmt werden müssen. Gestimmte Schalen leuchten. Der Klangweiser öffnet dann die Fundkammer. Eine zweite gefüllte Truhe steht im Lesepavillon. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `mondseen:Klanghof 3~reich`. [Klanghof-Prüfszene](../scenes/klanghof.ts)

Der **Feldbrunnen** hat einen gemauerten Schacht mit Wasser am Grund und einer Leiter. Der **Wanderertrog** fasst eine Reihe aus drei, fünf oder sieben Wasserblöcken. Beide Wasserstellen liegen seitlich am gepflasterten Weg durch den Hof. Die Rastbank kann offen, unter einer Laube oder hinter einem Windschutz stehen. In der Vorratskiste findest du einen Krug, Stäbe und eine Laterne. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `steppe:Wasserstelle 4~reich` und `temperate:Wasserstelle 12~reich`. [Wasserstellen-Prüfszene](../scenes/wasserstellen.ts)

Der **Waldschuppen** hält den Holzvorrat unter einem Pult- oder Giebeldach trocken. Auf der anderen Seite steht eine Werkbank. Beim **Köhlerunterstand** liegen ein oder zwei Meiler auf derselben Arbeitsebene wie der Unterstand. In der Kiste liegen Kohle, Feuerstein und Stäbe. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `temperate:Waldarbeit 4~reich` und `temperate:Waldarbeit 30~reich`. [Waldarbeit-Prüfszene](../scenes/waldarbeit.ts)

Das **Waldbrückchen** führt über einen Wasserlauf, eine Kiesrinne oder ein Moosbett. Der **Steg über die Farne** läuft gerade oder mit einem seitlichen Versatz über feuchten Grund mit ein oder zwei flachen Wasserstellen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `nebelwald:Walduebergang 3~reich` und `nebelwald:Walduebergang 23~reich`. [Waldübergänge-Prüfszene](../scenes/walduebergaenge.ts)

Im **Wanderergärtchen** wechseln Beetplan, Umfriedung und Pflegezustand. Die **Kräuterterrasse** hat zwei oder drei Ebenen mit einem mittigen oder seitlichen Treppenaufgang. In beiden Gärten lässt sich die Pflanze des jeweiligen Bioms ernten. In der Vorratskiste liegen Werkzeug und Ernte. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `temperate:Gartenecke 27~reich` und `temperate:Gartenecke 22~reich`. [Weggärten-Prüfszene](../scenes/weggarten.ts)

Im **Zeltlager am Wanderweg** stehen zwei bis vier begehbare Zelte auf abgestützten Holzböden. Ihr Platz, die Farbe der Plane und der Zustand wechseln mit dem Seed. In der Vorratskiste am Zugang liegt ein Feueranzünder. Damit lässt sich die Feuerstelle zwischen den Zelten benutzen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `steppe:Wanderlager 32~reich` und `temperate:Wanderlager 16~reich`. [Wanderlager-Prüfszene](../scenes/wanderlager.ts)

Das **Biwak am Hang** hat eine offene Nische oder eine steinerne Windblende, ein bis zwei Liegeplätze und eine kleine Notvorratskiste. Das **Winterlager** hat eine Tür und eine Feuerstelle mit Kamin. Je nach Seed gibt es einen Windfang, zwei oder drei Liegeplätze und ein Dach aus Schiefer oder Kupfer. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `frostfjord:Bergschutzhütte 28~reich` und `frostfjord:Bergschutzhütte 6~reich`. [Berghütten-Prüfszene](../scenes/bergschutzhutten.ts)

Auf der **Netztrocknerei** hängen Netze an zwei oder drei Gestellen. Sie lassen sich an der Werkbank herstellen und in zwei Richtungen aufhängen. Der **Schwemmholzschuppen** hat einen Anleger, einen Platz zum Sortieren und einen gedeckten Holzvorrat. Beide Arbeitsplätze haben eine Leiter vom Wasser und eine gefüllte Vorratskiste. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Pfahlwerk 0~reich` und `frostfjord:Pfahlwerk 14~reich`. [Küstenarbeit-Prüfszene](../scenes/kuestenarbeit.ts)

Am **Perlenriff** verteilen sich zwei bis vier Muschelbänke in unterschiedlichen Riffplänen. Öffne eine Leuchtmuschel, um die Perle freizulegen. Der **Frachtsegler auf Grund** hat eine offene Bordseite, durch die man in den Laderaum schwimmen kann. Rumpfform, Bruchseite und Ladung wechseln mit dem Seed. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `suedsee:Tauchfund 0~reich` und `mediterran:Tauchfund 18~reich`. [Tauchfunde-Prüfszene](../scenes/tauchfunde.ts)

An der **Kaimauer mit Treppe** führt eine gepflasterte Fläche vom Ufer zum Wasser. Breite, Treppenlage und Mauerwerk variieren mit dem Seed. In der Kiste liegen Seil und eine Laterne. Die **Steinschüttung am Watt** hat einen breiten, flachen Fuß und einen niedrigen Kamm. Sie kann gerade, seewärts gebogen oder mit zwei erhöhten Enden entstehen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Gezeitenwerk 96~reich` und `mediterran:Gezeitenwerk 12~reich`. [Gezeitenwerk-Prüfszene](../scenes/gezeitenwerk.ts)

In der **Töpferstätte** stehen je nach Seed ein Kuppel- oder Flaschenofen und ein überdachter Arbeitsplatz mit Keramik. Der **Doppelte Ziegelofen** hat zwei nutzbare Brennkammern mit eigener, geteilter oder versetzter Anordnung. Hole Lehm und Kohle aus der Vorratskiste, um Terrakotta oder Ziegel zu brennen. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `mediterran:Brennhof 18~reich` und `hafermark:Brennhof 18~reich`. [Brennhöfe-Prüfszene](../scenes/brennhoefe.ts)

Beim **Bemoosten Windwurf** hat der umgestürzte Stamm eine Wurzelscheibe mit flacher Mulde dahinter. Je nach Seed wachsen Porlinge oder Leuchtmoos am Stamm. In der **Umgestürzten Hohlbuche** findet man einen offenen Stamm, erntereife Schleierleuchtlinge oder ein Wandererversteck mit Vorräten. Liegendes Totholz lässt sich mit der Axt bergen und in zwei Richtungen wieder platzieren. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `nebelwald:Totholz 35~reich` und `nebelwald:Totholz 8~reich`. [Totholz-Prüfszene](../scenes/totholz.ts)

Das **Wurzelkloster** gruppiert drei bis fünf Räume um einen Kreuzgang. Größe, Grundriss, Baualter und Schäden variieren mit dem Seed. Die Kapelle hat farbige Spitzbogenfenster mit herstellbarem Bleiglas. In der Kräuterkammer gibt es eine Werkbank und Pilze. Hinter dem drehbaren Regal im Skriptorium liegt eine Archivkiste. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `wurzelwildnis:Wurzelkloster 127~reich` und `nebelwald:Wurzelkloster 146~reich`. [Wurzelkloster-Prüfszene](../scenes/wurzelkloster.ts)

Die **Waldkapelle** ist ein kleiner Rastplatz am Wanderweg. Der Seed bestimmt Chor oder Vorhalle, Fensterfarbe und Dachzustand. Die Weggabe steht offen oder liegt in einer Nische, die man durch Benutzen des leuchtenden Dornsiegels freilegt. Beispiele auf einer ovalen Insel mit **768 × 768 Blöcken** sind `wurzelwildnis:Waldkapelle 14~reich` und `temperate:Waldkapelle 18~reich`. [Waldkapellen-Prüfszene](../scenes/waldkapelle.ts)

In den **Sonnengeoden** stehen zwei bis vier Kristallkammern mit farbigen Fenstern entlang der Sonnenlinsengalerie. Aktivierst du das Sonnenlichtschloss über dem hinteren Durchgang, öffnet sich die Schatzkammer. Darin liegen Sonnenprismen, Leuchtkristalle und ein weiteres Schloss. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `sonnengeoden:Expedition 0~reich`. [Sonnenlinsengalerie-Prüfszene](../scenes/sonnenlinsengalerie.ts)

#### Haus der wandernden Stunde

Zwischen zwei gebogenen Messflügeln steigt eine Sandsteintreppe zu einer kupfernen Sonne hinauf. Auf dem Absatz kannst du die **Stundentafel** mit Rechtsklick oder **K** ablesen. Sie zeigt die örtliche Inselzeit. Nachts, bei dichtem Nebel oder starker Bewölkung verschwinden die Stundenstriche im Schatten. Die Tafel lässt sich mitnehmen und auf einem freien Platz wieder aufstellen.

Unter der Treppe liegen Schreibstube, Bett und Lohnarchiv. Hier hat Sila die Schichten der Geodenschleifer nachgetragen, wenn Staub die Sonne verdeckte. Wer sich vom Hafenmeister auf die Suche nach **Silas Lohnbuch** schicken lässt, bekommt nach dem Besuch am Steg 15 Würfeltaler. Die Sterndeuter am Kartenpult kennen Silas Geschichte. Ihr Hinweis führt zu einem drehbaren Regal und den zurückgelegten Sonnenprismen.

Beide Testinseln haben die Form **Oval** und messen **768 × 768 Blöcke**. Der Wanderweg vom Steg ist ausgeschildert. Die Messflügel reichen je nach Seed zehn oder dreizehn Blöcke von der Treppenachse nach außen. [Prüfszene](../scenes/wanderstunde.ts)

| Testseed | Mittelpunkt X, Y, Z | Meridiantreppe | Ausladung je Flügel |
|---|---|---|---|
| `sonnengeoden:Wanderstunde 0~reich` | −53, 65, −80 | 12 Stufen | 13 Blöcke |
| `sonnengeoden:Wanderstunde 7~reich` | 100, 55, 11 | 16 Stufen | 10 Blöcke |

| Breite Quadranten über dem violetten Gestein | Hohe Treppe mit vergoldetem Peilring |
|---|---|
| ![Die beiden kupfergedeckten Skalen flankieren die zwölfstufige Treppe](szenenbilder/wanderstunde/breite-quadranten.webp) | ![Über dem Hof führt die schmale Treppe bis zum Peilring](szenenbilder/wanderstunde/hohe-treppe.webp) |
| **Schreibstube mit Kartenpult und Schlafplatz** | **Offenes Sonnenfach im Lohnarchiv** |
| ![Sterndeuterin Wiebke am Kartenpult unter dem Sonnenmosaik](szenenbilder/wanderstunde/schreibstube.webp) | ![Das offene Regal gibt den Weg zur Reserve frei](szenenbilder/wanderstunde/offenes-sonnenfach.webp) |

![Die kupferne Stundentafel mit Schattenstift auf dem oberen Absatz](szenenbilder/wanderstunde/stundentafel.webp)

Im **Sporendelta** steht das Sporenpfahlwerk auf erhöhten Stegen. Je nach Seed verzweigt sich der Hauptsteg oder führt in Schleifen um zwei bis vier überdachte Flügel. Im Pilzarchiv steht eine Kiste mit Taukappen und einer Sporenlaterne. Die Laterne streut violette Lichtpartikel und lässt sich an der Werkbank herstellen. [Expeditionsszene](../scenes/expeditionsfund.ts)

Auf den **Donnerweiden** variiert der Windring zwischen Ellipse, Doppelring und offener Sichel. Unter den Steinen liegen zwei bis vier Wetterkammern. Die Windsammler über und unter der Erde leuchten bei stärkerem Wind heller. Hinter dem Steintor findest du Sturmnieten und einen Windsammler zum eigenen Bauen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `donnerweiden:Expedition 1~reich`. [Windring-Prüfszene](../scenes/windring.ts)

In den **Alpen** führt der beschilderte Pfad zum Hangkloster mit farbigen Fenstern. Unter der Pilgerhalle liegen je nach Seed zwei bis vier Felskammern. Die Treppe liegt links oder rechts in der Halle. Hinter einem Steintor steht eine Kiste mit Silber und Leuchtkristallen. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `alpen:Felskapelle 18~reich`. [Hangkloster-Prüfszene](../scenes/hangkloster.ts)

Am Ufer kann ein **Lotsenhaus mit Küstenfeuer** stehen. Der Seed bestimmt die Seite des Turms, zwei bis vier Turmgeschosse und zwei bis drei Wachträume. Im Lager findest du eine Kiste mit Kupfer und einer Küstenlinse. Auf der Turmgalerie kannst du das Küstenfeuer ein- und ausschalten. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `suedsee:Küstenfeuer 16~reich`. [Lotsenhaus-Prüfszene](../scenes/lotsenhaus.ts)

**Windklamm** ist ein Fjordbiom mit offenem Meerzugang, Felswänden, Lärchenwäldern und goldgrünen Hochweiden. Schnee bleibt meist den höchsten Flanken vorbehalten. In den Landebuchten kann eine Teerholzwerft stehen, hoch über dem Wasser eine Windwehr oder eine Signalwarte. Die Werft öffnet sich zum Wasser und hat je nach Seed eine oder zwei überdachte Hellingen mit hölzernen Rümpfen. Hinter der Halle liegen Werkraum, Taulager mit Vorratskiste und manchmal eine beheizbare Kammer. Mit etwas Glück findest du beim Tauchen den versunkenen Kettenkai. Fjordquader, Teerholzbohlen, Flechtbandsteine und Windlaternen sind an der Werkbank herstellbar. Für die gezeigte Insel wähle in der Inselverwaltung 1.024 × 1.024 Blöcke, die Form **Oval** und den Seed `windklamm:Kaltwasser~reich`. [Windklamm-Prüfszene](../scenes/windklamm.ts)

**Rotbruch** ist eine rote Ödnis mit verzweigten Lavaspalten, kargen Tafelbergen und seltenen Akazien. Im Sammelmodus findest du Glutdornschoten, versteinerte Rippen und Farnabdrücke. Aus Narbenfels, Glasschutt, Schwefel und Obsidian fertigt die Werkbank Schlackenziegel, Brandgratreliefs und grün leuchtendes Schwefelglas. Die Expedition kann zur Schlackenfeste, zu Grünbrandöfen, zum Rippenfeld oder zur Gespaltenen Brandnadel führen. Eine Treppe führt ins Rippenfeld hinab. Tiefe, Gesteinsschichten, Stollen und Probennische ändern sich mit dem Seed. Hinter dem Steintor lagern gesammelte Proben. Eine Glutbrücke entsteht, wenn der Generator zwei begehbare Landungen über derselben Lavaspalte findet. Das Beispiel nutzt **Oval**, **1.024 × 1.024 Blöcke** und `rotbruch:Schlackentor 5~reich`. [Rotbruch-Prüfszene](../scenes/rotbruch.ts)

**Nebelkrone** ist ein dunkles Inselmoor aus Grautorf, Grabschiefer und Bleichkies. Je nach Seed und Fundortdichte findest du die Schwebende Abtei, die Arkaden der Stille, eine Versunkene Gruft oder die Irrlichtwarte. Eine breite Treppe führt zum Langhaus der Abtei mit Chor, farbigen Fensterrosen und zwei bis fünf Seitenräumen. Die Lage der Reliquienkammer, Turmform und der Erhaltungszustand ändern sich mit dem Seed. Im Archiv und in der Reliquienkammer stehen befüllte Kisten. Grabschiefer, Bleichkies, Quarz und Leuchtkristalle liefern die Zutaten für das Kryptenmauerwerk, den Knochenfries, Irrlichtglas, Gratpfeiler, Runenpflaster und Kryptentreppen. Nebelbeeren wachsen im Moor. Für alle vier Fundorte wähle **Oval**, **512 × 512 Blöcke** und `nebelkrone:Glockenmoor 1~reich`. [Nebelkrone-Prüfszene](../scenes/nebelkrone.ts)

**Grauweite** ist eine graue Kalksteppe mit rauer Muschelküste. An echten Süßwasserseen wechselt der Steppenstaub zu grünem Quellrasen mit Akazien und Dornbirnen. Im Quellgarten führen Terrassen zu zwei bis vier Pavillons. Öffnest du den Quellschieber, fließt das aufgestaute Wasser in ein tieferes Mosaikbecken. Im überdachten Samenlager stehen Dornbirnen, Quellboden und ein weiterer Schieber in einer Fundkiste. Weitere Fundorte sind die Rippenrast, die Kalkgratwarte, eine Salzhütte auf Pfählen und der versunkene Wellenhof. Aus den regionalen Materialien entstehen unter anderem Windkalkquader, Quellmosaik, Windtuch und Salzlaternen. Die Wetterautomatik mischt trockenen Dunst und Sandböen mit Küstenwind. Alle fünf Fundorte findest du mit **Oval**, **512 × 512 Blöcken** und `grauweite:Windbecken 0~reich`. [Grauweite-Prüfszene](../scenes/grauweite.ts)

**Kronenfall** verbindet niedrige Ahornrücken, karge Brachen und nasse Senken mit den Ruinen eines alten Königreichs. In der Feste Dornkrone führen Treppen aus dem Hof auf beide Wehrgänge. Der Seed bestimmt Dach und Zustand des Thronsaals sowie drei bis sechs Hofräume. Im Vorratslager und hinter dem leuchtenden Siegel der Wappenkammer stehen Fundkisten. Daneben können die Kapelle der stillen Ernte, der Brachenhof mit erntbarer Graugerste, die Zisterne am alten Markt, das Uferzollhaus Grauwehr und ein verwilderter Wegschrein entstehen. Kronenquader, Hofpflaster, Dornwappen, Wachtlaternen, Pilgerfenster und Kronenstufen lassen sich an der Werkbank herstellen. Für alle sechs Fundorte wähle **Oval**, **768 × 768 Blöcke** und `kronenfall:Dornmark 0~reich`. [Kronenfall-Prüfszene](../scenes/kronenfall.ts)

Auf großen Urban-Inseln wächst das Straßennetz des Hauptorts. Je nach Seed finden bis zu vier weitere Orte Platz. Wo das Gelände eine trockene Verbindung zulässt, führen asphaltierte Landstraßen von einem Ortsnetz ins nächste. Auf Gebirgsinseln kann der Steg an einer flachen Küste, sanften Hügeln, einer Talbucht oder einer Felsbucht liegen. Die F3-Anzeige nennt den Küstentyp beziehungsweise die Anzahl der Orte und Landstraßen.

Alle 56 Biome haben in Generator 30 je zwei zusätzliche regionale Fundorte und einen passenden Werkbankblock. In den Alpen stehen Schutzhütten und Gratwarten, im Mittelmeerraum Terrassen mit einem Presshaus, im Regenwald Kronenstege und in Urban ein Lagerhaus mit Ladebuchten. Im Mondsee liegen begehbare Uferbauten und betauchbare Ruinen mit Leuchtpflanzen. [Regionale Fundorte](../src/world/prefabs/island/definitions/regional) · [Materialien](../src/blocks/definitions/decoration/regional)

Die Wetterautomatik unterscheidet unter anderem Monsunwälder, salzige Dünen, alpine Grate und stürmische Küsten. [Biomklima](../src/world/biome-atmosphere.ts)

Generator 31 gibt neuen Alpeninseln kantige Gipfel mit steilen Flanken und unterschiedlich ausgeprägten Graten. Die Gebirgszüge bleiben über Sättel verbunden. Die höhere Dauerschneegrenze lässt mehr von den gefalteten Lagen aus Granit, Kalkstein, Schiefer und Serpentin sichtbar. Auf den Flanken liegen Geröllfelder. Inseln aus Generator 30 behalten ihr Gelände, ihre Bauten und ihren Fortschritt. Eine Alpeninsel erhält das neue Relief beim Erstellen oder beim bestätigten Zurücksetzen im Adminmenü. Spielstände vor Generator 30 werden gemäß der Entwicklungsregel neu erzeugt.

Generator 32 wählt für neue Alpeninseln eine von acht Gebirgsformen. Für einen gezielten Start kannst du etwa `alpen:Säntis`, `alpen:Eiger`, `alpen:Mont Blanc`, `alpen:Matterhorn`, `alpen:Drei Zinnen`, `alpen:Seiser Alm`, `alpen:Jura` oder `alpen:Graubünden` als Seed verwenden. Ein Namenszusatz verändert die konkrete Insel, behält aber die gewählte Gebirgsform bei. Die F3-Anzeige nennt die Variante. Die dauerhafte Schneebedeckung reicht von grünen Hochalmen und Jurakämmen bis zu Hochlagen mit Gletscherzungen. Spielstände aus Generator 30 und 31 behalten ihr Relief.

Ab Generator 33 haben ausgewählte Berge einen gepflasterten Wanderweg mit Steinstufen. Ein Stichweg führt unterwegs zur Almhütte, der Hauptweg endet am Gipfelkreuz. Die Routen entstehen aus dem Seed und folgen trockenen Aufstiegsseiten. Zum Ausprobieren eignet sich der Seed `alpen:Graubünden-0~reich` auf einer ovalen Insel mit 768 × 768 Blöcken. Bestehende Inseln mit älterem Generator erhalten die Wege beim Neugenerieren.

Ab Generator 34 stehen an manchen Gipfeln umgekehrte Kreuze mit eigenen, seedbasierten Fundorten. Die Dekoration passt sich dem Hang an und hält den Aufstieg frei.

Ab Generator 35 sind neu erzeugte Aufstiegswege vier Blöcke breit. Die Steintreppen führen ohne Sprünge bis zum Gipfel und zur Almhütte. Einzelne Abschnitte sind mit Laternen am Wegrand beleuchtet. Ältere Inseln erhalten die breiten Wege beim Neugenerieren.

Ab Generator 36 folgen Gipfelwege zusätzlichen Hangkurven und sind je nach Abschnitt zwei bis vier Blöcke breit. Naturstein, Schiefer, Kalkstein und Lärchenholz wechseln sich ab. An ausgesetzten Stellen stehen Gratseilgeländer oder Berghandläufe. Der Seed `alpen:Graubünden-3~reich` zeigt die Varianten auf einer ovalen Insel mit 768 × 768 Blöcken. Stege auf Gebirgsinseln suchen eine flachere, landeinwärts offene Stelle an der Küste. Bei älteren Generatoren bleiben die gespeicherten Stegpositionen erhalten.

Ab Generator 37 beginnen die erschlossenen Wanderwege am landseitigen Ende des Bootsstegs. Mehrere Gipfel können sich den Zuweg teilen. Visiere einen Wegweiser an, um Richtung und Entfernung zum nächsten Gipfel oder zur Almhütte zu lesen. Der Seed `alpen:Graubünden-3~reich` bietet zwei erschlossene Gipfel auf einer ovalen Insel mit 768 × 768 Blöcken.

Auf der Inselkarte (F6) sind Wanderwege als orange Linien und Wegweiser als anklickbare Fahnen markiert. Die Fahnen zeigen Ziele, Himmelsrichtungen und Entfernungen. Ab Generator 38 sind Gipfelwege überwiegend fünf Blöcke breit und die Zuwege vom Steg meist drei. Laternen stehen entlang der Zuwege und Aufstiege und können auf Geländern sitzen.

Ab Generator 39 erhalten erschlossene Gipfel eigene Namen. Wo das Gelände es zulässt, verbinden Gratwege mehrere Gipfel. Auch in anderen Biomen führen Abzweige vom Steg zu Gebäudeeingängen. Wegbreite und Belag passen sich dem Gelände an. Kurze Lücken lassen sich mit abgestützten Bohlenwegen überbrücken, und durch Fels führen bei Bedarf beleuchtete Tunnel mit regionalem Mauerwerk oder Holzbalken. Die Fundortdichte und die erreichbaren Eingänge bestimmen, welche Wege entstehen.

Zum Ausprobieren eignen sich `alpen:Graubünden-3~reich` für eine Gratverbindung und `grauweite:Landweg 6~reich` für Tunnel und Bohlenweg. Wähle jeweils **Oval** und **768 × 768 Blöcke**. [Prüfszene für Tunnel und Bohlenweg](../scenes/wanderpass.ts)

Generator 40 plant Wege in allen Biomen. Er bevorzugt wichtige erreichbare Fundorte und erkennt neben Türen auch offene Höfe und andere begehbare Zugänge. Wenn der Steg von den Fundorten getrennt liegt, führt ein ausgeschilderter Weg zu einem Aussichtspunkt. Die Beläge passen zum Ziel und zum Biom. Im Frostfjord führen Schieferpfade durch die Landschaft, in Feuchtgebieten wechseln Bohlen und feste Trittflächen, und an Ruinen überwachsen Moos und Erde das alte Pflaster. Probiere `frostfjord:Weitblick~reich` auf einer ovalen Insel mit **768 × 768 Blöcken** für Wege zur Fjordküche und zum Hangkloster.

Ab Generator 41 gehört jeder platzierte Fundort zum Wegenetz. Die Planung verbindet vorhandene Wege und Brücken, erschließt Pfahlbauten und markiert Tauchplätze bei Wracks und Riffen. Kurze, flache Querungen können einfache Steinbrücken mit niedriger Brüstung erhalten. Über längere Wasserlücken und tiefe Schluchten führen Hängebrücken mit Hanf-, Eisen- oder Kupfertragseilen, schlanken Abhängungen und beleuchteten Türmen. Welche Bauweise zum Einsatz kommt, hängt vom Gelände, Biom und Seed ab. Ein Fundort kann auf einen nahen Bauplatz ausweichen, wenn der erste Standort keinen sicheren Zugang zulässt. Für ein Beispiel wähle `suedsee:Inselsprung~reich`, **Archipel** und **768 × 768 Blöcke**. [Prüfszene für die Hängebrücke](../scenes/haengebruecke.ts)

Generator 42 nutzt bestehende Wege als gemeinsame Hauptstrecken. Neue Fundorte bekommen möglichst kurze Zubringer. Wegweiser an Gabelungen zeigen die Ziele und den Rückweg zum Bootssteg. Auf der Inselkarte erscheint jeder gemeinsam genutzte Abschnitt einmal. In Treppentunneln sitzen die Lampen bündig in der Decke und an flachen Portalen in der Seitenwand. Die neue Planung greift beim Anlegen und Zurücksetzen von Inseln.

Hängebrücken verankern ihre Tragseile in Türmen auf beiden Deckkanten. An Kurven und verengten Decks enden die Seile am letzten tragfähigen Turmpaar. Die Korrektur der Brückenteile greift auch auf Inseln mit Generator 41.

Generator 43 plant Übergänge über Wasser und Schluchten mit vorhandenen Brücken-Prefabs. Die Querungen haben eigene, aus dem Seed erzeugte Namen auf den Wegweisern und der Inselkarte (**F6**). Zugänge zu Naturpfaden sind ausgeschildert. Schiefer und Sandstein passen die Wegmarken an kalte und trockene Regionen an. In den Alpen markieren Kreuze, Obelisken und Statuen ausgewählte Gipfel. Je nach Gelände führen Naturpfade, Leitern, kurze Felstunnel oder Gratwege hinauf. An Gabelungen stehen die Ziele auf einem gemeinsamen Schild. Oben am Gipfel weist eine granitene Wegmarke auf einen weiterführenden Gratpfad hin, wenn einer vorhanden ist. Zum Ausprobieren wähle `a57381c1da8d8fc5~reich`, **Alpen**, **Archipel** und **1024 × 1024 Blöcke**. [Prüfszene für die Nordwand-Querung](../scenes/bruecken.ts) · [Prüfszene für Hochalmen](../scenes/gipfelfund.ts)

Ab Generator 89 bevorzugt das Wegenetz gleichmäßigere Steigungen. Wo es sich lohnt, führt ein Weg auf einer Aufschüttung, über eine kurze Holz- oder Steinbrücke oder durch einen Felsrücken. Tunnel halten auch über Stufen und Leiterausstiegen Kopffreiheit. Lampen sitzen in der Decke oder an den Portalen. Je nach Biom und Seed fassen Holzbalken oder Mauerwerk einzelne Portale ein. Auf Kletterwegen, Bergpfaden und verwachsenen Wegen zeigen Terrakottamarken an Felswänden oder Windrosenmosaike am Boden den Verlauf, auch an Leiterübergängen. Auf `grauweite:Landweg 6~reich` (768 × 768, Oval) sind Aufschüttung, Brücke und Tunnel auf dem Weg zum Schalenhof zu sehen.

Generator 44 fügt geschwungene Schluchten, Grotten und verzweigte Tunnel hinzu. Wo sich ein trockener Zugang anbinden lässt, führt ein ausgeschilderter Weg vom Steg zum Höhleneingang. F6 zeigt diese Zugänge. Die tieferen Kammern entdeckt man unter Tage, teils nur durch Graben. Je nach Biom liegen dort Quellseen mit leuchtenden Pflanzen, Frostgrotten, Kristallkammern, alte Schienenstollen, Krypten oder Lavabecken. Alle Hohlräume bestehen aus veränderbaren Weltblöcken. Für einen ausgeschilderten Eingang wähle `temperate:Schacht~reich`, **Oval** und **512 × 512 Blöcke**. [Prüfszene für Klamm und Stollen](../scenes/hoehlen.ts) · [Höhlen ab Generator 98](#unter-der-insel)

Das **Erfolgsjournal** öffnet sich mit **F7**, über die Pause oder über die Startansicht. Es zeigt erreichte und offene Erfolge mit Fortschritt und Datum. Ziele zählen unter anderem Fußwege, Kletter- und Schwimmstrecken, Überfahrten, Fundorte, Höhlen und Handwerk. Fundorte müssen aus höchstens zehn Metern sichtbar sein. Weltweit zählt jeder Bauwerkstyp pro Biom einmal, auf der Insel jeder einzelne Fundort. Weltweite Erfolge sind dem jeweiligen Servercharakter zugeordnet. Ein Insel-Reset löscht deren Inselerfolge und ihren Fortschritt. Weltweite Erfolge bleiben erhalten.

Höhenziele erscheinen, sobald die Geländeprüfung oder ein Besuch einen ausreichend hohen natürlichen Gipfel bestätigt. Für **Über den Wolken** musst du auf mindestens **650 m** stehen. Flug und selbst gebaute Türme zählen dafür nicht. Neue Erfolge erscheinen nacheinander mit ihrem Pixelabzeichen und einem eigenen Klang für Bronze, Silber oder Gold.

**F3** zeigt neben den FPS die längste Framezeit und die Anzahl langsamer Frames. Das **Diagnoseprotokoll** im Pausen- und Fehlerbildschirm lässt sich kopieren. Es erfasst Pausen zwischen Bildern, verspätete Timer, langsame Chunk-Antworten und die CPU-Zeit für Fernansicht, Licht, Effekte, Spiegelung und den WebGL-Aufruf. Die Zeit des WebGL-Aufrufs misst, wie lange der Aufruf den Hauptthread beschäftigt.

Der Name eines größeren Fundorts erscheint beim Betreten im HUD. Mit **F3** siehst du zusätzlich die Fundortdichte, die Anzahl der Orte und die Konfiguration des aktuellen Bauwerks. Seed und Bauplatz beeinflussen Fassaden, Dachformen, Baustoffe, Innenräume und einzelne Bauteile. [Stadtviertel](../scenes/stadtviertel.ts) · [Ländliche Fundorte](../scenes/laendliche-fundorte.ts)

Drei große Bauwerke haben eigene begehbare Innenräume. Das Hamburger Rathaus steht in den **Sturmwerften** mit dem Portal zur Wasserseite. In **Kronenfall** führen die Portale unter den Doppeltürmen des Kölner Doms ins Kirchenschiff. Auf **Urban**-Inseln führt im Reichstagsgebäude eine Treppe aus dem Plenarsaal auf die Dachterrasse. Unter der Glaskuppel blickst du von der Galerie zurück in den Saal.

Mit **Oval**, **768 × 768 Blöcken** und dem angegebenen Seed findest du die Bauwerke an diesen Koordinaten. Die Beispiele sind mit Generator 94 geprüft. Die Y-Werte bezeichnen den Standpunkt über dem Boden.

| Bauwerk | Seed | Position (X, Y, Z) | Szenenbilder |
| --- | --- | --- | --- |
| Hamburger Rathaus | `sturmwerften:Stadtreise 2~reich` | 134, 47, −100 | [Außenansicht](szenenbilder/hamburger-rathaus/aussen.png) · [Ratssaal](szenenbilder/hamburger-rathaus/innen.png) |
| Kölner Dom | `kronenfall:Stadtreise 1~reich` | −58, 71, −111 | [Außenansicht](szenenbilder/koelner-dom/aussen.png) · [Mittelschiff](szenenbilder/koelner-dom/innen.png) |
| Deutscher Bundestag im Reichstagsgebäude | `urban:Stadtreise 0~reich` | 150, 41, −28 | [Außenansicht](szenenbilder/deutscher-bundestag/aussen.png) · [Plenarsaal](szenenbilder/deutscher-bundestag/innen.png) |

In der **Stadtbibliothek** führen Treppen zu Galerien über dem offenen Lesesaal. Breite, Holz, Fensterfarben und Pflegezustand ändern sich mit dem Seed. Ein Regal lässt sich drehen. Dahinter liegen bis zu drei Archivkammern und eine gefüllte Kiste. Das Beispiel nutzt **Quadrat**, **512 × 512 Blöcke** und `urban:Quartier 0~normal`. [Stadtbibliothek-Prüfszene](../scenes/stadtbibliothek.ts)

Die **Karawanserei am Handelsweg** kann als ländlicher Fundort in mehreren Biomen entstehen. Hinter dem Tor liegt ein Brunnen-, Waren- oder Feuerhof mit zwei Raumflügeln. Der Seed wählt vier bis acht Kammern und verlegt Gaststube und Vorratslager. Reisende finden Gebrauchsgüter in der Gaststube und Handelsware hinter dem Lagertor.

Die **Versunkene Arkadengalerie** lässt sich durchtauchen. Der Seed wählt einen Prozessionsgang, eine Kreuzgalerie oder einen Säulenhof mit ein bis drei Seitenkammern. In der Bergungskammer liegt eine Perlenkiste. Mit dem Gezeitenprisma schaltest du türkisfarbenes Licht und aufsteigende Lichtpunkte ein oder aus.

Im **Nordwerk-Speicher** führt eine Treppe zu Maschinenraum und Vorratskammer. Je nach Seed kommen eine Werkstatt, eine tiefere Treppe oder mehr Wasser im Becken hinzu. Löse den Druckschieber, um das Wasser in den eingefassten Ablauf fließen zu lassen.

Die **Wurzelsteigen** verbinden zwei bis vier Kronenplattformen. Eine Treppe beginnt am Waldboden. Je nach Seed geht es geradeaus oder über versetzte Wurzelbrücken bis zum überdachten Sammlerlager mit Vorratskiste.

Im Kreativkatalog findest du unter **Massivblöcke**, **Treppen** und **Halbblöcke** sechs aufeinander abgestimmte Materialserien aus Klinker, Ziegel und Quaderstein. Zwei Halbblöcke desselben Materials lassen sich zu einer vollen Zelle verbinden. Stuckgesims, Rosette, Schlussstein und Bronzemedaillon stehen unter **Ornamente & Stuck**. Unter **Hof & Zeltlager** findest du Heuballen und Zelttuch. Zwei passende schräge Zeltplanen findest du unter **Dachblöcke**. Die Werkbank bietet Rezepte für die Materialien, Bauformen und Ornamente. Bücherregale und Frachtverschläge lassen sich an Fundorten bergen oder im Kreativkatalog auswählen.

Korallen, Perlmuscheln, Waldporlinge, Vermessungssteine und versteinerte Muschelreliefs findest du im Sammelmodus an Fundorten. Taurollen, Bakenfeuer, Schnitzpfähle, salzgebleichte Planken und Windrosenmosaike kannst du auch an der Werkbank fertigen. Alle elf Blöcke stehen im Kreativkatalog.

In den **Mondseen**, im **Leuchtmoor** und in ausgewählten bestehenden Biomen findest du leuchtende Flora. Sternquell und Laternentang beleuchten Wasser und Untergrund in Türkis, Mondkelche und Schleierleuchtlinge leuchten violett. Die **Tangwälder** bilden mehrstöckige Tangbestände, die **Perlenlagune** sandige Buchten mit Seegras und Korallen. Im Wasser verbergen sich auch versunkene Stege, Rifftore und Quellheiligtümer. Die acht neuen Pflanzen lassen sich von Hand sammeln und wieder setzen.

Der Survival-Rucksack reist mit dem Charakter. Er bietet 192 Plätze hinter den acht Plätzen der Werkzeugleiste, neue Funde füllen zuerst die Werkzeugleiste. **Sortieren** fasst gleiche Stapel zusammen und ordnet den Rucksack nach Werkzeugen, Blöcken und übrigen Gegenständen, die Werkzeugleiste bleibt dabei unverändert. Auf Kreativinseln nutzt du den Materialkatalog. Dein Rucksack steht auf der nächsten Survival-Insel wieder zur Verfügung. Bauten und Kisten bleiben auf der jeweiligen Insel.


Im Mehrspieler wird beim Besuch einer früheren Survival-Insel ein alter Inselbestand einmalig in den Rucksack übernommen. Reicht der Platz nicht, bleibt der Altbestand dort gespeichert, bis du mit genügend freien Plätzen erneut beitrittst.

### Inselverwaltung

Öffne **Pause → Adminmenü**, um Tageszeit, Wetter, Himmel und Umgebungseffekte einzustellen. Neue Inseln starten bei Wetter, Himmel und Effekten jeweils auf **Automatisch**. Jede der drei Auswahlen lässt sich separat ändern. Bei einem gewählten Himmelsereignis springt die Uhr bei Bedarf in die passende Tageszeit. Im Mehrspieler übernehmen alle auf der Insel dieselben Einstellungen. Sie bleiben beim Speichern und Laden erhalten.

Auf einer Survival-Insel schaltet **Temporäres Creative** nur deinen Charakter auf freies Bauen um. Du kannst fliegen, sofort abbauen und unbegrenzt Materialien aus dem Katalog verwenden. Beim Ausschalten kehrst du zu deinem Survival-Inventar zurück. Bauten bleiben gespeichert. Inselwechsel, Zurücksetzen, Neuladen und eine neue Mehrspieler-Verbindung beenden den Modus.

Wähle Seed, Biom, Größe und Form der Insel. **Zufällig** füllt das Seed-Feld mit einem Vorschlag. Erst **Insel zurücksetzen** erzeugt die Insel mit den gewählten Einstellungen neu. Bauten, Geländeänderungen, platzierte Kisten samt Inhalt und Feuer gehen dabei verloren. Inselname, Routen und getragene Inventare bleiben erhalten. Alle verbundenen Spieler landen am neuen Bootssteg. Gespeicherte Positionen dieser Insel beginnen dort ebenfalls neu.

**Zufällige Insel** würfelt Seed, Biom, Größe, Form und Tageszeit aus. Die Vorschläge starten mit automatischem Wetter, Himmel und Effekten für das neue Biom. Prüfe oder ändere den Vorschlag und bestätige dann **Insel zurücksetzen**, um alle Werte gemeinsam zu übernehmen.

Wer eine Insel angelegt oder entdeckt hat, verwaltet sie. Für bestehende Inseln ohne gespeicherten Besitzer kann der Server über `WUERFELWILD_ADMIN_DISCORD_IDS` eine kommagetrennte Liste von Discord-Benutzer-IDs mit inselübergreifenden Adminrechten hinterlegen. Die Rechte werden mit dem bestätigten WatchYT-Konto abgeglichen. Bei einer lokalen Installation macht `WUERFELWILD_EVERYONE_ADMIN=1` jeden Spieler auf jeder Insel zum Admin. Im WatchYT-only-Betrieb verweigert der Server diese Einstellung.

Unter **Spieler online** können Inseladmins anderen verbundenen Spielern Adminrechte erteilen oder entziehen. Erteilte Rechte bleiben für das jeweilige Konto auf dieser Insel gespeichert. Inselbesitzer und serverseitig eingetragene Admins behalten ihre fest zugewiesenen Rechte. Mit **Zum Spieler teleportieren** und **Spieler zu mir holen** lässt sich ein Spieler an einen freien, begehbaren Platz in der Nähe des anderen versetzen.

### Inselbiome

Jede neue Insel hat genau ein Biom. Der Seed bestimmt das Biom, die Küstenform und die Details. Bei einer Entdeckung bleibt es dauerhaft derselben Insel zugeordnet. Das aktuelle Biom steht im HUD und am Anleger. Die Routenliste zeigt auch die Biome der Zielinseln.

Wenn du ein bestimmtes Biom ausprobieren möchtest, beginne den Seed mit dem Kürzel und einem Doppelpunkt, etwa `vulkan:Morgenbucht`. Den Seed änderst du in der Inselverwaltung. Unkartierte Inseln erhalten beim Entdecken automatisch ein Biom.

| Biom | Seed-Kürzel | Landschaft und Materialien | Sammelbares Lebensmittel |
| --- | --- | --- | --- |
| Mediterran | `mediterran` | Hügelland mit Kalkstein, Terrakotta und Olivenlaub | Oliven |
| Sumpf | `sumpf` | Flache Wasserarme, Torf, Schilf und Weidenlaub | Moosbeeren |
| Wüste | `wueste` | Dünen, Sandstein, Kakteen und Bäume an einer kleinen Oase | Kaktusfrucht |
| Steppe | `steppe` | Offene Grasflächen mit trockenem Steppengras und rotem Lehm | Wildhirse |
| Vulkan | `vulkan` | Krater mit Basalt, Vulkanasche und leuchtendem Glutgestein | Feigen |
| Urban | `urban` | Straßennetz, Ziegelruinen und Beton | Äpfel |
| Regenwald | `regenwald` | Hohe tropische Bäume, Dschungelboden und Bambus | Kakaofrucht |
| Nadelwald | `nadelwald` | Fichtenhänge, Nadelwaldboden und Nadelzweige | Steinpilz |
| Schlamm | `schlamm` | Schlickbänke, flache Rinnen und schlammige Ufer | Wasserkastanien |
| Winterlande | `winterlande` | Schnee, vereiste Teiche und verschneite Fichten | Winterbeeren |
| Alpen | `alpen` | Alpenrasen, Granithänge, Schneegranit und Schneegipfel | Preiselbeeren |
| Klippen | `klippen` | Steile Küsten aus Kreidefels und Schiefer | Sanddornbeeren |
| Südsee | `suedsee` | Helle Korallenstrände, Palmen und flache Riffe | Ananas |
| Birkenhain | `birkenhain` | Helle Birkenstämme, Moos und weiße Ufer | Birkenpilz |
| Herbstwald | `herbstwald` | Ahorn mit orangefarbenem Herbstlaub und Bernsteinlehm | Haselnüsse |
| Mammutwald | `mammutwald` | Hohe Mammutbäume über dunklem Waldboden | Himbeeren |
| Mangroven | `mangroven` | Flache Wasserläufe, Schlick und Mangrovenholz | Nipa-Frucht |
| Savanne | `savanne` | Roter Sand und vereinzelte Akazien | Tamarinde |
| Zedernhochland | `zedernhochland` | Blauschiefergrate mit Zedern | Zedernkerne |
| Nebelwald | `nebelwald` | Bewaldete Senken mit Moos und grünem Serpentin | Pfifferling |
| Ebenholzdschungel | `ebenholzdschungel` | Dichte, hohe Baumkronen und helle Ufer | Wilde Mango |
| Basaltwüste | `basaltwueste` | Lavabecken zwischen Basalt- und Obsidiankanten | Feigenkaktusfrucht |
| Aschelande | `aschelande` | Lavabecken zwischen Tuff, Asche und Bimsstein | Aschebeeren |
| Salzpfanne | `salzpfanne` | Flache Senken mit Salzkruste | Queller |
| Gipsdünen | `gipsduenen` | Helle Dünen über Gipsstein | Wüstendattel |
| Marmorkarst | `marmorkarst` | Marmorkuppen mit Travertinufern | Wilde Mispel |
| Kupfercanyon | `kupfercanyon` | Terrassen aus Eisenfels und Terrakotta | Pinienkerne |
| Smaragdtal | `smaragdtal` | Eingeschnittenes Tal mit Serpentin und Lärchen | Waldmeister |
| Frostfjord | `frostfjord` | Schneehänge und vereiste Rinnen aus Blauschiefer | Moltebeeren |
| Kristallhochland | `kristallhochland` | Blauschieferrücken mit Amethystaufschlüssen | Bergheidelbeeren |

Alle 30 Biome haben tiefe See und mehrere Reliefvarianten. Wüsten wechseln etwa zwischen Dünen, Tafelbergen und Schluchten. Sümpfe bilden verzweigte Wasserläufe, flache Lagunen oder trockene Hügel. In den Alpen skalieren Höhe und Ausdehnung der Gebirgszüge mit beiden Inselmaßen. Auf großen Inseln bilden Hauptkämme und Seitengrate mehrere Gipfel, Kare und Täler. Breitere Vorberge und Küstenhänge verbinden das Hochland mit den Stränden. Das natürliche Relief reicht maximal bis Y 960, die Baugrenze liegt bei Y 1023.

Der Seed wählt zusätzlich zwischen 15 Inselformen. Darunter sind T, L, O mit Lagune, I, U, Y, Rechteck, Quadrat, Kreuz, Sichel, Raute, Doppelinsel, Oval, Archipel und die organische Küste. Ausrichtung, Proportionen und Küstenverlauf variieren je nach Seed.

Ein gemeinsamer Meeresboden verbindet die Teilinseln eines Archipels. Auch Lagunen und die Gewässer zwischen Doppelinseln haben eine flachere Bank. Zur offenen See hin sinkt der Boden bis zum Grundgestein ab.

Im Sammelmodus hältst du beim Anvisieren einer Nahrungspflanze kurz die linke Maustaste gedrückt. Im Ziehmodus verwendest du dazu **J**. Die Ernte landet direkt im Rucksack und reist mit der Figur. Bei vollem Rucksack bleibt die Pflanze stehen. Auf älteren gemäßigten Inseln wachsen Brombeeren.

### Mit Generator 94 auf Entdeckungstour

Auf `alpen:Kehrrötel 106~reich` (Oval, 768 × 768) liegen Stadel, Haus der drei Putzsterne, Kehrbogen, Zweiradmühle, Suonensteg und Wolkenbriefwarte auf derselben Insel. Für das Hospiz zur letzten Schale eignet sich `alpen:Feldstudie 0~reich` (Oval, 1024 × 1024). Maras Saatkammer findest du auf `aschelande:Feldstudie 0~reich` (Oval, 512 × 512) und die Spiegelzisterne auf `marmorkarst:Merets Probe 47~reich` (Oval, 768 × 768).

Die folgenden Bildreihen behalten ihre jeweiligen Generatorstände. Das [Fundortverzeichnis](prefab-katalog.md) nennt die aktuellen Koordinaten. Auch bei gleichem Seed können sich die Bauform und der Weg vom Steg geändert haben.

#### Schichtbad an der Quellfuge

Hinter dem beschilderten Vorplatz stehen drei Nischen aus geschichtetem Quarzit. In zweien kannst du eine Schale anschlagen. Höre auf ihren Ton und schau auf die Höhe der hellen Einlagen. Die trockene Fuge trägt einen farbigen Stein, aber keine Schale. Durch den Seitengang gelangst du ins kleine Bad. Ein flaches Ufer führt ins Wasser, der Ausstieg liegt am Ende der hellen Sitzkante.

Drei Schalen am Becken greifen die Tonhöhen, Farben und Längen aus dem Klangraum wieder auf. Stimme die beiden passenden Schalen und berühre den Klangweiser. Stimmt der Akkord, öffnet sich die Wand zur dampfenden Quellnische. Dort steht ein Trinkkrug für den Rückweg. Der Weg ist auch anhand der Nischen, Einlagen und leuchtenden Schalen lösbar.

| Natürliche Testinsel | Bauform | Zentrum X / Y / Z | Drehung |
| --- | --- | --- | --- |
| `alpen:Quellstimme 27~reich` | Breiter Terrassenflügel, tiefer und mittlerer Ton | −156 / 45 / −42 | R3 |
| `alpen:Quellstimme 7~reich` | Hohe Klangwarte, mittlerer und hoher Ton | 113 / 48 / 53 | R1 |

Die Testinseln sind oval, 768 × 768 Blöcke groß und mit Generator 88 erzeugt. Das Bad wird nach der Wegeplanung an seinem Eingang angeschlossen. Mit allen zehn Alpenbauten führen die beiden Inselwege zum selben Terrassenflügel beziehungsweise zur selben Klangwarte. Die Spielaufnahmen lassen sich mit `npm run scene -- schichtbad --set seed=27` oder `--set seed=7` wiederholen. Mit `--set quelle=zu` bleibt die Quellfuge geschlossen. [Prüfszene](../scenes/schichtbad.ts) · [Architektur und Spielvorbild](CLEAN_ROOM.md#schichtbad-an-der-quellfuge)

| Terrassenflügel auf Quellstimme 27 | Klangwarte auf Quellstimme 7 |
| --- | --- |
| ![Flache bepflanzte Dächer und seitlich auskragender Badeflügel](szenenbilder/schichtbad/terrasse.webp) | ![Zwei verschieden hohe Klangschächte über dem Hang](szenenbilder/schichtbad/warte.webp) |
| Ankunft am Vorplatz | Rufnischen im Klangraum |
| ![Eingangsplatte und Kupferfenster mit Durchblick in den Klangraum](szenenbilder/schichtbad/ankunft.webp) | ![Zwei klingende Nischen und eine stumme Lage](szenenbilder/schichtbad/klangraum.webp) |
| Kleines Bad mit Lichtfuge | Dampfende Quellnische |
| ![Flacher Einstieg, gefaltete Badetücher und langes Fenster am Wasser](szenenbilder/schichtbad/kleines-bad.webp) | ![Mineralbecken im Streiflicht und Truhe mit Trinkkrug](szenenbilder/schichtbad/quellnische.webp) |
| Geschlossene Fuge auf Quellstimme 27 | Derselbe Blick nach dem Stimmen |
| ![Drei ruhende Schalen vor der Fuge](szenenbilder/schichtbad/geschlossen.webp) | ![Zwei klingende Schalen und der Durchgang zur Quelle](szenenbilder/schichtbad/offen.webp) |
#### Oberlicht vom Gletschergrat

Unter dem grünen Kupferdach trittst du vom Inselpfad in Runas Trockenraum. Netze und Tücher hängen über der Bank. Hinter ihnen führt das Fensterband erst die Ostseite des Hauses hinauf, dann um die Ecke auf die Schlafgalerie. Zwischen den Kojen und der Rückwand endet das Kupferrohr aus dem Trockenraum. Öffne den **Wärmeschacht** mit Rechtsklick oder **K**. Das Eis am Klöppel schmilzt. Ein zweiter Rechtsklick auf die **Ankunftsglocke** lässt sie erklingen. Auf dem Rückweg kannst du durch das Fensterband den Pfad draußen verfolgen.

Beide Testinseln verwenden Generator **88**, Form **Oval**, **768 × 768** Blöcke und die Fundortdichte **Dicht erschlossen**. Die Herberge erhält ihren Bauplatz nach dem Anlegen der Inselwege. Beide Anker, Dachformen und Weganschlüsse wurden auch mit allen zehn Alpenbauten geprüft.

| Weltseed | Bauanker (X, Y, Z) | Eingang | Letzter Wegblock | Dachform |
| --- | --- | --- | --- | --- |
| `alpen:Gratlicht 41~reich` | 160, 125, 127 | Nord (R2) | 160, 123, 115 | Einzelklinge, ein seitlich versetzter Glasgrat |
| `alpen:Firnglas 288~reich` | 189, 248, 21 | Süd (R0) | 189, 245, 34 | Doppelfalte mit zwei Glasgraten |

| Einzelklinge auf Gratlicht | Doppelfalte auf Firnglas |
| --- | --- |
| ![Anstieg zur Herberge mit über eine Schulter fallendem Dach](szenenbilder/gratoberlicht/einzelklinge.webp) | ![Zwei Lichtgrate und die Kehle dazwischen](szenenbilder/gratoberlicht/doppelfalte.webp) |
| **Firnglas vom Weg** | **Trockenraum** |
| ![Kupferdach über dem Einlass und geknickte Stirnfassade](szenenbilder/gratoberlicht/firnglas.webp) | ![Nasse Gurte und Tücher über der Trockenbank](szenenbilder/gratoberlicht/trockenraum.webp) |
| **Kaskadentreppe** | **Kojengalerie** |
| ![Aufstieg entlang der abgestuften Verglasung](szenenbilder/gratoberlicht/kaskade.webp) | ![Lärchenkojen und Schachtkopf vor dem Fenster](szenenbilder/gratoberlicht/kojen.webp) |
| **Vor dem Öffnen** | **Nach dem Öffnen** |
| ![Die blau vereiste Glocke hängt über dem geschlossenen Zug](szenenbilder/gratoberlicht/glocke-eis.webp) | ![Freier Bronze-Klöppel über dem herausgezogenen Griff](szenenbilder/gratoberlicht/glocke-warm.webp) |

Die aktuelle Prüfszene öffnest du mit `npm run scene -- gratoberlicht --set "insel=Firnglas 69" --size 1056x660`. Die warme Glocke wählst du mit `--set glocke=warm`. [Prüfszene](../scenes/gratoberlicht.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#oberlicht-vom-gletschergrat)
#### Stadel der verlorenen Hausmarke

Vom Inselweg führt eine hölzerne Stiege über den Luftspalt auf die Tenne. Mine und Andri lagern hier ihre Ernten getrennt. Nimm die Garbe aus der Truhe am Eingang. Ihre Brücken- oder Gabelkerbe wiederholt sich auf einem der beiden Kerbhölzer hinten. Stelle die Garbe auf den Sockel darunter und benutze das Kerbholz. Eine Lampe quittiert die Einlagerung.

| Insel, jeweils 768 × 768, oval, Generator 88 | Zentrum X / Y / Z | Bauform |
| --- | --- | --- |
| `alpen:Graubünden-3~reich` | −69 / 78 / 42, R3 | Breite Langtenne mit seitlicher Trockengalerie und Brückengarbe |
| `alpen:Mines Tenne 1~reich` | 87 / 70 / 47, R0 | Hoher Lüfterstadel mit durchbrochenem Dachraum und Gabelgarbe |

Der ausgeschilderte Weg erreicht die Stiege auf „Graubünden-3“ bei −52 / 76 / 42 und auf „Mines Tenne 1“ bei 87 / 66 / 64. Die aktuelle Bauform lässt sich mit `npm run scene -- hausmarkenstadel` aufnehmen, die Einlagerung mit `npm run scene -- hausmarkenstadel --set "insel=Mines Tenne 1" --set garbe=verbucht`. [Prüfszene](../scenes/hausmarkenstadel.ts) · [Spielertest](../tests/hausmarkenstadel.test.ts)

| Langtenne | Lüfterstadel |
| --- | --- |
| ![Langtenne mit seitlicher Galerie](szenenbilder/hausmarkenstadel/langtenne.webp) | ![Lüfterstadel mit hohem Giebel](szenenbilder/hausmarkenstadel/luefterstadel.webp) |
| ![Kragplatten über den Stadelbeinen](szenenbilder/hausmarkenstadel/steinplatten.webp) | ![Tenne mit abgeteilten Kornständen](szenenbilder/hausmarkenstadel/tenne.webp) |
| ![Brückengarbe unter der passenden Kerbe](szenenbilder/hausmarkenstadel/brueckenkerbe.webp) | ![Licht über der verbuchten Gabelgarbe](szenenbilder/hausmarkenstadel/quittierlicht.webp) |
#### Nevèra vom letzten Schnee

Am Vorplatz führen zwei Wege weiter. Im offenen Geräteanbau steht die Abendmilch in der Truhe zwischen Heu, Seil und Krugregal. Hol die Kanne und trag sie durch die niedrige Tür in den runden Schneeschacht. Die Mauertreppe knickt am Schneestock ab. Am Grund, gegenüber dem gestreiften Pegelstab, schimmert neben einem Krug ein Eissims. Setze die warme Kanne darauf und benutze sie. Reif überzieht das Metall. Du kannst die gekühlte Kanne von Hand wieder aufnehmen und mit auf den Inselweg nehmen.

| Natürliche Testinsel | Bauform | Zentrum X / Y / Z | Drehung |
| --- | --- | --- | --- |
| `alpen:Firnkrug 0~reich` | Spitzkappe mit kurzer Laube | −178 / 41 / 53 | R0 |
| `alpen:Firnkrug 6~reich` | Flachkappe mit langer Remise | 47 / 50 / 180 | R3 |

Beide Inseln sind oval, 768 × 768 Blöcke groß und mit Generator 88 aufgenommen. Die Nevèra erhält ihren Bauplatz, nachdem die bestehenden Inselwege feststehen. Auch mit allen zehn Alpenbauten führen die Wege auf diesen Seeds zu den angegebenen Höfen. Die Szene lässt sich mit `npm run scene -- nevera --set seed=0` oder `--set seed=6` wiederholen. [Prüfszene](../scenes/nevera.ts) · [Quellen](CLEAN_ROOM.md#nevèra-vom-letzten-schnee)

| Spitzkappe und kurze Laube | Flachkappe und lange Remise |
| --- | --- |
| ![Runder Schneekeller, Aufzug und kurze Holzlaube auf Firnkrug 0](szenenbilder/nevera/spitzkappe.webp) | ![Flache Steinkappe neben der langen Remise auf Firnkrug 6](szenenbilder/nevera/flachkappe.webp) |
| Geräteanbau mit Milchtruhe | Abstieg und Schneestock |
| ![Milchtruhe und Krugregal im Geräteanbau](szenenbilder/nevera/remise.webp) | ![Blick vom Eingang über die abgewinkelten Stufen zum Schnee](szenenbilder/nevera/schacht.webp) |

| Rundschacht an der Talseite | Milchkanne nach dem Kühlen |
| --- | --- |
| ![Abgesetzte Kalk- und Granitlagen am Rundbau](szenenbilder/nevera/rundbau.webp) | ![Die vom Reif überzogene Milchkanne am blanken Eissims](szenenbilder/nevera/eissims.webp) |
#### Suonensteg am Dursthang

Vom Wegweiser führt eine Freitreppe auf den Wartungssteg. Links liegt der offene Lärchenkännel, rechts fällt der Hang unter den aus dem Fels ragenden Tragbalken ab. Die Hornkanzel trägt ein kleines Kupferdach über dem Quellmaul. An der Gedeckten Lehne begleitet ein langes hölzernes Schutzdach den Hüterweg. In der Stube liegen Seil und Messkrug an der Arbeitsbank. Auf der anderen Seite der Rinne stehen zwei Schützen. Hebe die Schütze bei der Garbe für die Heuwiese oder die beim Krug für die Krautwiese. Jede Portion läuft über vier Geländestufen bis in ihr eigenes Messbecken.

| Natürlicher Weltseed | Bauform | Zentrum X / Y / Z | Drehung |
| --- | --- | --- | --- |
| `alpen:Wasserkehr 766~reich` | Hornkanzel | 42 / 66 / −113 | R1 |
| `alpen:Wasserkehr 211~reich` | Gedeckte Lehne | −168 / 158 / 100 | R2 |

Beide Inseln sind oval, 768 × 768 Blöcke groß und mit Generator 88 bei dichter Erschließung erzeugt. Der Steg erhält seinen Platz, sobald die ursprünglichen Inselwege feststehen. Die Fundorte und die letzten fünf Wegzellen vor ihren Freitreppen stimmen im Einzelentwurf und im Katalog mit allen zehn Alpenbauten überein. [Spielbare Prüfszene](../scenes/suonensteg.ts)

| Hornkanzel am Fels | Gedeckte Lehne |
| --- | --- |
| ![Die Freitreppe führt zur Hornkanzel und zur Schützenstube.](szenenbilder/suonensteg/hornkanzel.webp) | ![Ein durchgehendes Holzdach schützt den Wartungsweg.](szenenbilder/suonensteg/lehne.webp) |
| ![Wasser im offenen Kännel neben dem Wartungssteg.](szenenbilder/suonensteg/kaennel.webp) | ![Kraghölzer unter dem Laufsteg.](szenenbilder/suonensteg/kragholz.webp) |

| Vor der Wasserzuteilung | Nach dem Öffnen der Heuschütze |
| --- | --- |
| ![Die beiden steinernen Gerinne und Messbecken liegen trocken.](szenenbilder/suonensteg/wiesen-trocken.webp) | ![Das Wasser steht im Messbecken der Heuwiese. Das Becken unter den Kräutern bleibt trocken.](szenenbilder/suonensteg/wiesen.webp) |

Die beiden Aufnahmen zeigen dieselben Wiesen auf `alpen:Wasserkehr 211~reich`. Die Schützen lassen sich von Vrenis Arbeitsstube aus betätigen. [Blick in die Schützenstube](szenenbilder/suonensteg/stube.webp)

#### Maras Saatkammer unter Bims

Die kupfernen Mohnkapseln weisen in den Aschelanden den Weg zu einem Gewölbe. Unter ihren geschlitzten Kronen blüht am Eingang schon roter Mohn. Im Schutzlager hatte Mara die Hälfte ihrer Saat in den Rocksaum genäht. Nach der ersten Ernte an der Aschenziegelei wurde dieser Stoff zum Sieb. Die Chronik **Saat unter Bims** und der Besuchsauftrag **Zwei Portionen für den Heimweg** erzählen die Geschichte weiter.

Steig zwischen den Beeten die Basalttreppe hinab. Am Ende der Saatfächer hängen die bestickten Stoffbahnen über dem Sortiertisch. Mit **Rechtsklick** drehst du die kleine Kapsel. Ihr Schnabel wandert erst zum Ölkrug und dann nach rechts zum roten Saumsieb. Jetzt kannst du unter die Kapsel greifen und aus der Truhe zwei Portionen **Maras Mohnsaat** nehmen. Die dritte Drehung schließt die Lade. Auf dem Rückweg kannst du aus der Werkzeugleiste eine Portion auf die freie Erde im Eingangsbeet setzen. Der rote Mohn erscheint sofort.

Beide Fundorte entstehen mit **Generator 88**, Inselform **Oval**, **768 × 768 Blöcken** und Fundortdichte **Dicht erschlossen**. Der Zugang bezeichnet den letzten Wegblock vor der Außentreppe.

| Weltseed | Bauanker (X, Y, Z) | Zugang (X, Y, Z) | Bauform |
| --- | --- | --- | --- |
| `aschelande:Maras Saum 0~reich` | −152, 46, 71 | −170, 42, 71 | Zwei hohe Kapseln, vier Regalgruppen |
| `aschelande:Maras Saum 1~reich` | 101, 42, 83 | 101, 41, 68 | Drei versetzte Kapseln, sechs Regalgruppen in der breiteren Kammer |

| Hoher Zwillingsstand | Dreikapselbeet |
| --- | --- |
| ![Zwei kupferne Mohnkapseln über dem hellen Bimsrücken](szenenbilder/maras-saatkammer/zwillingsstand.webp) | ![Drei gestaffelte Kapseln vor dem Hang der Aschelande](szenenbilder/maras-saatkammer/dreikapselbeet.webp) |
| **Schlitze unter den sternförmigen Kronen** | **Eingang mit Mohnbeeten** |
| ![Gerippte Kupferkörper, offene Samenschlitze und radialer Messingdeckel](szenenbilder/maras-saatkammer/kronen.webp) | ![Das Mohnzeichen im Bogen über der Basalttreppe](szenenbilder/maras-saatkammer/bimstor.webp) |
| **Saatfächer und Rocksaum** | **Sortiertisch** |
| ![Beleuchtete Regalgruppen und das bestickte Band an der Rückwand](szenenbilder/maras-saatkammer/saatarchiv.webp) | ![Drehkapsel, Ölkrug, Körner im roten Saumsieb und Saatbrief mit Mohnsiegel](szenenbilder/maras-saatkammer/sortiertisch.webp) |
| **Geschlossene Lade** | **Freigelegte Truhe** |
| ![Die Front mit vier Mohnsiegeln unter der ruhenden Kapsel](szenenbilder/maras-saatkammer/lade-zu.webp) | ![Der Schnabel zeigt zum Sieb und die Truhe ist zugänglich](szenenbilder/maras-saatkammer/lade-offen.webp) |

Die Aufnahmen lassen sich mit `npm run scene -- maras-saatkammer --set seed=0 --size 1200x750` und `npm run scene -- maras-saatkammer --set seed=1 --set lade=zu --size 1200x750` wiederholen. [Prüfszene](../scenes/maras-saatkammer.ts) · [Quellen und Eigenentwürfe](CLEAN_ROOM.md#maras-saatkammer-unter-bims)

#### Kronenpost am Roten Siegel

Im Mammutwald erkennst du die Kronenpost an der Schreibfeder auf dem Kupferdach. Unter dem großen Brief am Giebel liegt der Wurzelschalter. Hier erzählt die Person am Schalter von Jette und der Fährfrau, die eines Abends am falschen Ufer auf die Marktleute wartete. Am Bootssteg kannst du für die Besuchsquest **Post für die letzte Fähre** nach Jettes Siegel fragen.

Benutze unten den **Fährbrief im Seilkorb**. Zwei Treppenläufe führen außen um den Stamm zur zwölf Blöcke höheren Sortierstube. Zwischen den Rollenfächern liegt jetzt der Brief. Sein Gewicht hat den bemalten Laden darunter gehoben. Öffne die Truhe und nimm das Fährlicht mit. Benutze den quittierten Brief für die Rückfahrt des Korbs. Am Schreibtisch stehen Waage und Tintenfläschchen unter dem Fenster.

Beide Prüfinseln sind **oval, 768 × 768 Blöcke**, mit einem ausgeschilderten Zugang vom Bootssteg. Die Wipfelhöhe bezeichnet die Y-Differenz vom Bauanker bis zum obersten Nadelblock. Die Astausladung gibt die Länge des untersten Kronenasts vor.

| Weltseed | Bauanker (X, Y, Z) | Wipfelhöhe | Astausladung | Stubenbreite |
| --- | --- | ---: | ---: | ---: |
| `mammutwald:Fährwachs 0~reich` | 64, 43, 86 | 32 | 8 | 15 |
| `mammutwald:Fährwachs 1~reich` | 173, 40, 13 | 38 | 12 | 11 |

| Breite Stube im dichten Wald · Seed 0 | Hohe Krone über der Außentreppe · Seed 1 |
| --- | --- |
| ![Die Schreibfeder ragt vor der Baumkrone über das Kupferdach](szenenbilder/kronenpost/breite-stube.webp) | ![Beide Treppenläufe zwischen Wurzelschalter und schmaler Hochstube](szenenbilder/kronenpost/hoher-baum.webp) |
| **Der Fährbrief am Wurzelschalter** | **Der angekommene Korb über dem geöffneten Fährfach** |
| ![Korb, Laterne und Seile neben der ersten Treppe](szenenbilder/kronenpost/wurzelschalter.webp) | ![Rotes Wachssiegel auf dem Brief und Truhe unter dem Korb](szenenbilder/kronenpost/faehrfach.webp) |
| **Rindenbriefe in der Sortierstube** | **Schreibtisch am Waldfenster** |
| ![Rollenfächer und bemaltes Fachwerk unter dem Oberlicht](szenenbilder/kronenpost/hochstube.webp) | ![Tintenfläschchen, Waage und Leselicht am Fensterplatz](szenenbilder/kronenpost/schreibpult.webp) |

Die Aufnahmen lassen sich mit `npm run scene -- kronenpost --set seed=0 --size 1280x800` und `npm run scene -- kronenpost --set seed=1 --set brief=unten --size 1280x800` wiederholen. [Prüfszene](../scenes/kronenpost.ts) · [Architektur und Spielreferenz](CLEAN_ROOM.md#kronenpost-am-roten-siegel)

#### Nachtfalterhaus der Dochtzählerin

Zwei gekämmte Fühler ragen über der Tür aus den Baumkronen. Im Dämmerhain erzählte man sich, dass Edda hier zwei Dochte hinter einem Laken brennen ließ. Die dunklen Falter auf dem Stoff und die beiden hellen Augen dazwischen wiesen den Köhlern bei Nebel den Heimweg. Heute stehen ihr Bett und die Werkbank mit Ölfläschchen noch unter dem gläsernen Dachfirst. Am Fenster hängen Seidenkokons über Mondkelchen und Pilzen.

Folge vom Bootssteg dem ausgeschilderten Weg. In der Stube findest du zwischen den dunklen Augen des Wandbilds einen Messinggriff. **Benutze den Dochtzug**. Beide Augen leuchten auf und die Holzklappe unter dem Griff gibt eine Truhe mit zwei Kupferlaternen und drei Leuchtfeigen frei. Ein zweiter Zug schließt das Fach. Bereits entnommene Vorräte bleiben in deinem Rucksack.

Beide Testinseln haben die Form **Oval** und messen **768 × 768 Blöcke**. Die Spannweite ist der Abstand über beide Vorderflügel einschließlich ihrer Randblöcke. Der Anstieg wird vom Flügelansatz bis zur Spitze gemessen.

| Seed | Hausmitte (X, Y, Z) | Spannweite | Anstieg | Kammzähne je Fühler |
| --- | --- | ---: | ---: | ---: |
| `daemmerhain:Dochtwache 0~reich` | 203, 42, −120 | 35 Blöcke | 5 Blöcke | 2 |
| `daemmerhain:Dochtwache 9~reich` | −77, 40, −39 | 29 Blöcke | 9 Blöcke | 3 |

| Breite Flügel über dem Hain · Seed 0 | Steiles Flügelpaar über dem Eingang · Seed 9 |
| --- | --- |
| ![Vier gefleckte Flügel und der gläserne Dachfirst zwischen den Kronen](szenenbilder/nachtfalterhaus/fluegel.webp) | ![Hohe Dachschalen und zwei Messingfühler über der Eingangstreppe](szenenbilder/nachtfalterhaus/portal.webp) |

![Die Stube mit Werkbank, Büchern, Seidenkokons am Fenster und geöffneter Lampentruhe](szenenbilder/nachtfalterhaus/stube.webp)

| Eddas geschlossenes Fach · Seed 9 | Der Dochtzug hat die Augen entzündet · Seed 0 |
| --- | --- |
| ![Dunkle Augenflecken und die runde Marke der Holzklappe](szenenbilder/nachtfalterhaus/fach-zu.webp) | ![Zwei helle Augen über der freigelegten Truhe](szenenbilder/nachtfalterhaus/fach-offen.webp) |

Die Aufnahmen entstehen mit `npm run scene -- nachtfalterhaus --set seed=0 --size 1280x720` und `npm run scene -- nachtfalterhaus --set seed=9 --set fach=zu --size 1280x720`. [Prüfszene](../scenes/nachtfalterhaus.ts) · [Entwurf und Quellen](CLEAN_ROOM.md#nachtfalterhaus-der-dochtzählerin)

#### Kehrbogen der roten Lore

Über dem Einschnitt trägt die gekrümmte Steinbahn einen schmalen Wartungsweg. Folge vom ausgeschilderten Inselpfad der Treppe über die Bögen. Hinter dem letzten Pfeiler verschwindet das Gleis unter einem Felsrücken. In der Galerie stehen die Kisten an einem zweiten Gleis. Ein Rechtsklick auf den messingfarbenen Rangierhebel zieht Seras rote Erzmulde zum Verladen dorthin. Ein zweiter stellt sie auf dem Streckengleis bereit. Die schmale Grubenbahn gehört zum Depot.

| Weltseed | Bauanker (X, Y, Z) | Zugang vom Inselpfad | Gewölbe und Galerie |
| --- | --- | --- | --- |
| `alpen:Kehrrötel 31~reich` | 101, 127, 134 (R3) | 125, 126, 134 | Zwei weite Bögen, breites Depot |
| `alpen:Kehrrötel 54~reich` | −101, 69, 75 (R2) | −101, 66, 48 | Drei kurze Bögen, schmales Depot |

Beide Inseln sind oval, 768 × 768 Blöcke groß und mit Generator 88 dicht erschlossen. Der Kehrbogen wird nach dem Wegenetz platziert. Beide Bauanker, Drehungen und Pfadanschlüsse gelten auch mit allen zehn Alpenbauten. Die Prüfszene zeigt mit `npm run scene -- kehrbogen --set seed=54` die drei kurzen Bögen. Für die zwei weiten Bögen verwende `--set seed=31`, für den Wagenvergleich auf derselben Insel zusätzlich `--view ladegleis --set gleis=strecke` oder `--view ladegleis --set gleis=ladung`. [Prüfszene](../scenes/kehrbogen.ts) · [Entwurfsquellen](CLEAN_ROOM.md#kehrbogen-der-roten-lore)

| Zwei weite Öffnungen | Drei kurze Öffnungen |
| --- | --- |
| ![Zwei Steinbögen über der steilen Alpenwiese](szenenbilder/kehrbogen/zwei-boegen.webp) | ![Drei Bögen vor dem Felsdepot und dem Nadelwald](szenenbilder/kehrbogen/drei-boegen.webp) |
| **Blick unter das Gewölbe** | **Der Weg durch die Kurve** |
| ![Helle Bogensteine und zurückspringender Pfeilerfuß](szenenbilder/kehrbogen/pfeiler.webp) | ![Vom Treppenkopf krümmt sich die Bahn ins Portal](szenenbilder/kehrbogen/kurve.webp) |
| **Lore am Streckengleis** | **Lore am Ladegleis** |
| ![Lore am ersten Prellbock neben dem gelben Rangierhebel](szenenbilder/kehrbogen/streckengleis.webp) | ![Rangierte Lore neben dem Kistenstapel](szenenbilder/kehrbogen/ladegleis.webp) |

![Die drei Talfenster belichten das Gewölbe über Weiche und Ladeplatz](szenenbilder/kehrbogen/felsgalerie.webp)

#### Polarlicht-Weberei in den Winterlanden

Über dem Schieferdach hängt zwischen zwei hölzernen Nadelöhren ein breites Leitband. Einst trennte die Weberin Enna den hellen Saum vom Tuch ihrer Mutter und knüpfte ihn im Schneesturm an die Wegstangen. Am letzten Streifen fand sie morgens einen fremden Handschuh. Ihre Geschichte steht in der Ortschronik.

Die Stufen an der Veranda führen zum Gewichtswebstuhl. Öffne links neben seinem Fuß die Materialtruhe. Benutze im Sammelmodus die hängenden Webgewichte unter dem angefangenen Tuch. Aus zwei **Hellen Zelttüchern** und einem **Kristall** webst du zwei **Polarlicht-Leitbänder**. Der Vorrat reicht für vier Bänder. Du kannst sie mitnehmen und zur Wegmarkierung aufstellen. Die türkisfarbene Borte leuchtet im Dunkeln.

Auf beiden Beispielinseln wählst du **Oval**, **768 × 768 Blöcke** und **Verstreute Fundorte**. Der Seed bestimmt Hallenbreite, höhere Nadel, gegenüberliegenden Färbererker und Zahl der losen Bandenden.

| Seed | Standort (X, Y, Z) | Blick vom Eingang |
| --- | --- | --- |
| `winterlande:Ennas Saum 0~normal` | −71, 41, −113 | 25 Blöcke breite Halle, hohe Nadel rechts, zwei lose Enden |
| `winterlande:Ennas Saum 2~normal` | 67, 48, 127 | 21 Blöcke breite Halle, hohe Nadel links, drei lose Enden |

![Leitband über der schmaleren Halle unter dem Polarlicht, Fahrt 2](szenenbilder/polarlicht-weberei/2/nadeldach.png)

![Färbererker und Eingang der breiteren Halle im Tageslicht, Fahrt 0](szenenbilder/polarlicht-weberei/0/faerbererker.png)

![Gewichtswebstuhl mit fertiger Borte, gespannten Fäden und Materialtruhe am linken Fuß, Fahrt 0](szenenbilder/polarlicht-weberei/0/webstube.png)

Die Aufnahmen lassen sich mit `npm run scene -- polarlicht-weberei --set fahrt=0 --size 1200x750` und `--set fahrt=2` wiederholen. [Prüfszene](../scenes/polarlicht-weberei.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#polarlicht-weberei)

#### Hospiz zur letzten Schale

Nela kommt oft erst nach dem Essen über den Pass, weil sie bei langsameren Wanderern bleibt. Im Hospiz wartet eine zugedeckte Schale auf sie. Vom Inselpfad steigst du in den Windfang und biegst rechts in die Pilgerstube. Der Platz am Kopfende des Gemeinschaftstischs ist am violetten Tuch zu erkennen. Durch die Tür neben der Durchreiche geht es in die Küche.

Öffne die Truhe beim Ofen mit **Rechtsklick** oder **K**. Nimm die zugedeckte Pilgerschale in deine Werkzeugleiste, wähle sie aus und stelle sie oben auf das violette Tuch. Heb anschließend den Docht des kleinen Tischlichts daneben. Jetzt steht Nelas Gerstensuppe offen und das Licht brennt. Im anderen Flügel führt ein Durchgang zu den Bänken der Andachtsnische.

Beide Testinseln verwenden Generator **88**, Form **Oval**, **768 × 768** Blöcke und die Fundortdichte **Dicht erschlossen**. Das Hospiz wird nach den bestehenden Wegen platziert. Sein Eingang zeigt bergwärts. Talseitig reicht der gemauerte Sockel bis auf den natürlichen Hang. In der Einzelprüfung und mit allen zehn Alpenbauten haben beide Dächer dieselben Anker und Weganschlüsse.

| Weltseed | Bauanker (X, Y, Z) | Eingang | Letzter Wegblock | Kapellendach |
| --- | --- | --- | --- | --- |
| `alpen:Passlicht 130~reich` | −42, 87, 112 | West (R1) | −55, 84, 112 | Offener Dachreiter unter patiniertem Kupfer |
| `alpen:Passlicht 40~reich` | −124, 66, −77 | Süd (R0) | −124, 63, −64 | Breiter Quergiebel mit Ziegeldeckung |

| Dachreiter | Quergiebel |
| --- | --- |
| ![Das lange Passhaus mit grüner Glockenhaube](szenenbilder/letzte-schale/dachreiter.webp) | ![Über dem Kapellenflügel sitzt ein ziegelroter Quergiebel](szenenbilder/letzte-schale/quergiebel.webp) |
| **Talsockel auf Passlicht 130** | **Waldkante auf Passlicht 40** |
| ![Die Rückwand des Hospizes mit hohem Mauersockel am Hang](szenenbilder/letzte-schale/sockel-dachreiter.webp) | ![Quergiebel und gestufter Sockel oberhalb der Bäume](szenenbilder/letzte-schale/sockel-quergiebel.webp) |
| **Windfang** | **Pilgerstube** |
| ![Pforte mit zwei Lampen und versetztem Eingang zur Stube](szenenbilder/letzte-schale/pforte.webp) | ![Der gedeckte Gemeinschaftstisch zwischen Küche und Kapelle](szenenbilder/letzte-schale/stube.webp) |
| **Küche** | **Andachtsnische** |
| ![Truhe mit der letzten Portion neben dem großen Ofen](szenenbilder/letzte-schale/kueche.webp) | ![Dunkle Pfeiler und warme Lampen vor dem Fenster](szenenbilder/letzte-schale/andacht.webp) |
| **Nelas freier Platz** | **Gedeckt und beleuchtet** |
| ![Violettes Tuch am Tischende und kalter Docht](szenenbilder/letzte-schale/frei.webp) | ![Gerstenkörner und Schnittlauch in der Schale vor dem brennenden Tischlicht](szenenbilder/letzte-schale/gedeckt.webp) |

Die Aufnahmen lassen sich mit `npm run scene -- letzte-schale --set seed=130 --size 1056x660` sowie `--set seed=40 --set tisch=gedeckt` wiederholen. [Prüfszene](../scenes/letzte-schale.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#hospiz-zur-letzten-schale)

#### Rochenhaus am offenen Knoten

Vor der Kelpküste liegt ein kupferner Rochen mit ausgebreiteten Flossen. Unter seinem aufgebogenen Schwanz reicht eine Treppe ins Wasser. Schwimm zwischen den beiden Pfählen an Bord und geh durch den offenen Kupferkranz in die Wachstube. Hier hat die Hafenwache zwischen Koje und Kartenpult ihr Fernrohr aufgestellt. Die mittlere Treppe führt fünf Blöcke unter den Meeresspiegel. Von der Bank in der trockenen Galerie siehst du durch die Scheiben auf Tang, Fächerkorallen und das gestreifte Lot der Boje.

| Seeseite mit Boje | Einstieg am Heck |
| --- | --- |
| ![Blick vom Meer auf die hochgezogenen Kupferflossen, den offenen Bug und die vorgelagerte Boje](szenenbilder/rochenhaus/bug.webp) | ![Über die Wassertreppe gelangt man durch den offenen Kranz in die Wachstube](szenenbilder/rochenhaus/anleger.webp) |

Der unterbrochene Kranz erinnert an Miras Rettung im Tangbogen. Nach dem Besuch der Küstenpfahlwacht führt das dritte Kapitel von »Der offene Knoten« ins Rochenhaus. Mit **Rechtsklick** oder **K** setzt du an der **Haspel vor dem Galeriefenster** die rot-weiße Marke. Geh die Treppe hoch, durch die seitliche Tür zum Bug und über die niedrige Stufe ins Wasser. Schwimm zur Boje und zieh dort an der **Antwortklampe**. Das Bakenfeuer bestätigt den Zug. Zurück in der Galerie ist das Fach am Fuß der Treppe offen. In seiner Truhe liegen drei Rollen Rettungstau und eine Seebake. Ein weiterer Dreh an der Haspel holt die Marke ein und schließt das Fach.

Beide Fundorte entstehen mit Generator **88**, der Form **Oval**, einer Größe von **512 × 512 Blöcken** und der Dichte **Verstreute Fundorte**. Die Koordinaten bezeichnen den Mittelpunkt an der Wasserlinie. Die Galerie liegt auf beiden Inseln auf Gehhöhe Y 26, die Wachstube auf Y 33.

| Natürlicher Seed | Mittelpunkt (X, Y, Z) | Blick durchs Bugfenster | Bauform |
| --- | --- | --- | --- |
| `kelpkueste:Miras Lot 1~normal` | 188, 31, 75 | Osten | Gleitflug mit flachen Spitzen, 33 Blöcke Spannweite und drei Fensterbuchten |
| `kelpkueste:Miras Lot 7~normal` | −204, 31, 15 | Westen | Wendeschlag mit hochgezogenen Spitzen, 45 Blöcke Spannweite und fünf Fensterbuchten |

| Gleitflug über dem Wasser | Wendeschlag vor der Küste |
| --- | --- |
| ![Schmale, flach ausschwingende Flossen hinter dem Anlegesteg auf Lot 1](szenenbilder/rochenhaus/gleitflug.webp) | ![Weit gespannte Flossen mit aufgebogenen Spitzen auf Lot 7](szenenbilder/rochenhaus/wendeschlag.webp) |

| Wachstube auf Deck | Haspel vor den Bugfenstern |
| --- | --- |
| ![Kartenpult, Koje und vergitterter Treppenabgang in der Wachstube](szenenbilder/rochenhaus/wachstube.webp) | ![Haspel und Probentisch vor den verglasten Buchten der trockenen Galerie](szenenbilder/rochenhaus/haspel.webp) |

| Vom Trockenen ins Tangbeet | Von der Seeseite ans Glas |
| --- | --- |
| ![Durch das Bugfenster sind Lotgewicht und Korallen im Meer zu sehen](szenenbilder/rochenhaus/tangfenster.webp) | ![Die Fenstergalerie bei einem Tauchgang durch den Tang](szenenbilder/rochenhaus/tauchgang.webp) |

| Haspel betätigt | Zug auf der Boje erwidert |
| --- | --- |
| ![Rot-weißer Signalball über der Antwortklampe](szenenbilder/rochenhaus/signalball.webp) | ![Leuchtende Seebake und niedergelegtes Tau nach dem Rücksignal](szenenbilder/rochenhaus/bakensignal.webp) |

Die beiden Bildserien lassen sich mit `npm run scene -- rochenhaus --set lot=1 --set signal=gesetzt --size 1200x720` und `npm run scene -- rochenhaus --set lot=7 --set signal=erwidert --size 1200x720` wiederholen. [Prüfszene](../scenes/rochenhaus.ts) · [Spielertest](../tests/ray-house.test.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#rochenhaus-am-offenen-knoten)

#### Haus der drei Putzsterne

Die Durchfahrt des Engadinerhauses, der Sulèr, führt vom Inselpfad durch das Rundbogentor bis auf den Holzboden der Scheune. Die Stube mit Kachelofen und gedecktem Tisch liegt seitlich. Seraina hat drei Werkproben hinterlassen. Die Stuben-, Sulèr- und Scheunenschablone wenden jeweils eines der Putzfelder neben dem Eingang. Die zwei kleinen Sterne gehören unter die große Sonne. Läuft die Ranke über beide Fugen, öffnet der Prüfstempel das Fach mit Gesellenmedaille und Silber.

| Testinsel · 768 × 768 · oval · Generator 88 | Zentrum X / Y / Z | Bauform |
| --- | --- | --- |
| `alpen:Serainas Kalk 9~reich` | −70 / 92 / 9, R3 | Erkerhaus mit Querheustock. Die Stubenschablone ist gewendet. |
| `alpen:Serainas Kalk 19~reich` | 49 / 132 / −184, R3 | Langhaus mit Längsscheune. Stuben- und Sulèrschablone sind gewendet. |

Der ausgeschilderte Weg führt auf „Serainas Kalk 9“ bei −59 / 88 / 7 und auf „Serainas Kalk 19“ bei 60 / 126 / −186 an den Vorplatz. Das Erkerhaus lässt sich mit `npm run scene -- putzsterne` aufnehmen, das Langhaus mit geöffnetem Gesellenfach mit `npm run scene -- putzsterne --set insel=19 --set band=geprüft`. [Prüfszene](../scenes/putzsterne.ts) · [Spielertest](../tests/putzsterne.test.ts)

| Erker und Querheustock | Langhaus und Längsscheune |
| --- | --- |
| ![Erker und Vorplatz](szenenbilder/putzsterne/erkerhaus.webp) | ![Längsscheune und Schieferdach](szenenbilder/putzsterne/langhaus.webp) |
| ![Rundbogentor und Trichterfenster](szenenbilder/putzsterne/tor.webp) | ![Getäfelte Stube mit weißem Kachelofen](szenenbilder/putzsterne/stube.webp) |
| ![Lärchenbohlen im Sulèr](szenenbilder/putzsterne/suler.webp) | ![Werkprobe zwischen Heu und Kornkiste](szenenbilder/putzsterne/scheune.webp) |
| ![Versatz in der Ranke vor dem Wenden](szenenbilder/putzsterne/versatz.webp) | ![Durchgehende Ranke über dem geöffneten Gesellenfach](szenenbilder/putzsterne/gesellenfach.webp) |

#### Spiegelzisterne unter der Karstrose

Im Marmorkarst wächst eine steinerne Rose aus vier Füßen über dem Lichtschacht. Der ausgeschilderte Weg führt zwischen den Laternen zu einer fünf Blöcke breiten Marmortreppe. Zwölf Stufen tiefer liegt Merets Brunnenstube. Als der Quellgarten trocken blieb, öffnete sie hier den Zulauf. Das Wasser erreichte alle drei Silberaugen. Noch am selben Abend fand das Dorf die verstopfte Leitung.

Geh am Messbecken vorbei zum grünen Vorratstank. **Rechts auf dem Sockel sitzt der Kippspiegel.** Benutze ihn mit Rechtsklick oder **K**. Das Kreuz im Wandspiegel und die drei Marken im Becken leuchten türkis. Öffne anschließend den **Soleverteiler** in der Mitte. Durch die Öffnung unter dem Griff läuft Wasser aus dem Tank in die drei Arme des Messbeckens. Der Spiegel lässt sich auch bei gefülltem Becken zurückkippen. Links stehen die Probenbank und drei Pegelkrüge auf gestaffelten Konsolen. In der Truhe rechts liegen drei glasierte Krüge zum Mitnehmen.

| Natürlicher Seed | Insel | Mittelpunkt (X, Y, Z) | Bauform |
| --- | --- | --- | --- |
| `marmorkarst:Merets Probe 6~reich` | Oval, 768 × 768 | 180, 63, −83 | Flache Schalenrose, sieben Außenblätter, 19 Blöcke lichte Hallenbreite |
| `marmorkarst:Merets Probe 119~reich` | Oval, 768 × 768 | −52, 39, 134 | Hohe Kelchrose, fünf Außenblätter, 15 Blöcke lichte Hallenbreite |

| Schalenrose auf Insel 6 | Kelchrose auf Insel 119 |
| --- | --- |
| ![Breite Marmorblüte mit sieben Außenblättern über dem offenen Treppengang](szenenbilder/spiegelzisterne/schalenrose.webp) | ![Steiler Rosenkelch über dem Laterneneingang im Karsttal](szenenbilder/spiegelzisterne/kelchrose.webp) |

| Eingang ins Gewölbe | Messkammer mit Wandspiegel |
| --- | --- |
| ![Blick zwischen zwei Salzlaternen die Treppe hinunter](szenenbilder/spiegelzisterne/abstieg.webp) | ![Beleuchteter Wandspiegel zwischen den Gewölberippen hinter dem Zulauf](szenenbilder/spiegelzisterne/messkammer.webp) |

| Trockene Silberaugen | Nach der Wasserprobe am selben Standort |
| --- | --- |
| ![Drei silberne Einlagen im Boden des trockenen Messbeckens](szenenbilder/spiegelzisterne/silberaugen-trocken.webp) | ![Unter dem geöffneten Zulauf steht Wasser über den türkis leuchtenden Messmarken](szenenbilder/spiegelzisterne/silberaugen-geflutet.webp) |

Beide Inseln wurden mit Generator 87 und 88 und der Fundortdichte **Dicht erschlossen** geprüft. Die Bilder zeigen Generator 88. Auf beiden Inseln entstehen auch Gratforum und Quellgarten. Die aktuelle Prüfszene läuft mit `npm run scene -- spiegelzisterne --set seed=47 --size 1200x750`. Mit `--set zulauf=zu` bleibt das Becken trocken. [Pegelkrüge und Probenbank](szenenbilder/spiegelzisterne/pegelkruege.webp) · [Prüfszene](../scenes/spiegelzisterne.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#spiegelzisterne-unter-der-karstrose)

#### Zweiradmühle am Klopfstein

Auf dem Alpenpfad führen steinerne Stufen zwischen zwei Laternen auf Annas Mühlenbrücke. Links und rechts münden hölzerne Gerinne unter den Schaufeln der Strauberräder. Hinter der Galerie führt jede Welle durch die Wand zu ihrem eigenen Arbeitsplatz. Im Dorf hören die Kinder an einem lockeren Schwellenstein, wann die drei Stampfen für die nächste Ladung Gerste laufen.

Hol Windkorn und Graugerste aus der Truhe unter dem mittleren Fenster. Auf der Galerie kennzeichnet ein Heuballen die **Schütze des Mahlgangs**, ein gefülltes Maß die **Schütze der Gerstenstampfe**. Heb eine Schütze mit **Rechtsklick** oder **K**. Das Rad dreht an, und drinnen kannst du die zugehörige Maschine benutzen. Drei Windkörner ergeben zwei Portionen Mehl. Drei Ähren Graugerste ergeben ein Maß geschälter Gerste, das du mitnehmen und aufstellen kannst. Lass beide Antriebe zusammen laufen oder schließe jede Schütze einzeln.

| Natürlicher Seed | Mittelpunkt X, Y, Z | Drehung | Radstube |
| --- | --- | --- | --- |
| `alpen:Klopftakt 17~reich` | 77, 41, −178 | R0 | Zwei kupfergedeckte Giebelhauben auf eigenen Stützen, Steindach über den Mahlräumen |
| `alpen:Klopftakt 3~reich` | 20, 45, −124 | R2 | Lange Laube unter einem Zedernpultdach mit Trockengittern, Ziegeldach über den Mahlräumen |

| Zwei Giebelhauben | Lange Laube |
| --- | --- |
| ![Die beiden kupfernen Hauben über der Mühlenbrücke am bewaldeten Hang](szenenbilder/zweiradmuehle/giebelhauben.webp) | ![Ziegeldach und durchgehende Zedernlaube am gepflasterten Inselpfad](szenenbilder/zweiradmuehle/radlaube.webp) |

| Mahlgang mit Trichter und Läuferstein | Drei Hämmer über dem Stampftrog |
| --- | --- |
| ![Der Trichter steht über dem Läuferstein in einem Lärchenholzrahmen](szenenbilder/zweiradmuehle/mahlgang.webp) | ![Versetzte Stampfhämmer und Arbeitsbank für die geschälte Gerste](szenenbilder/zweiradmuehle/stampfe.webp) |

Die Aufnahmen zeigen zwei ovale Inseln mit 768 × 768 Blöcken und dichter Erschließung in Generator 94. Sobald die Inselwege festliegen, sucht der Generator einen Platz für die Mühle. Mit `npm run scene -- zweiradmuehle --set seed=17` und `npm run scene -- zweiradmuehle --set seed=3 --set antrieb=gerste` kannst du beide Mühlen besuchen und die Arbeitsgänge nachspielen. [Beide Räder an der Brücke](szenenbilder/zweiradmuehle/raeder.webp) · [Schaufeln und Wellenlager](szenenbilder/zweiradmuehle/strauberrad.webp) · [Gerstenmaß an der Schütze](szenenbilder/zweiradmuehle/schuetze.webp) · [Korntruhe und Vorräte](szenenbilder/zweiradmuehle/kornstube.webp) · [Prüfszene](../scenes/zweiradmuehle.ts) · [Gestaltungsquellen](CLEAN_ROOM.md#zweiradmühle-am-klopfstein)
#### Wolkenbriefwarte

Die Postfrau am Pass konnte die Gipfelglocke im Nebel nicht hören. In der Warte über den Wolken bekommt sie deshalb einen Brief. Vom Inselpfad führt eine steinerne Treppe unter das grüne Vordach. Links in der Wetterstube geht es auf die untere Terrasse zum Schalenmesser. Die Innentreppe führt durch die Kuppel mit Fernrohr zum blauen Spiegel auf der oberen Terrasse.

Benutze beide Instrumente mit **Rechtsklick**. Der Schalenmesser hält die Windstärke fest, der Spiegel die Bewölkung. Jeder Messwert bleibt auf seiner eigenen Skala stehen, auch wenn das Wetter auf der Treppe umschlägt. Benutze anschließend die hölzerne Briefpresse auf dem Schreibtisch. Das gesiegelte Blatt liegt rechts daneben und lässt sich auch nach einem erneuten Laden lesen. Für die nächste Meldung braucht die Presse zwei frische Messungen.

| Weltseed | Bauanker (X, Y, Z) | Zugang vom Inselpfad | Dachform |
| --- | --- | --- | --- |
| `alpen:Wolkenpost 8~reich` | −65, 133, 74 (R3) | −50, 128, 74 | Doppelhaube mit kupfernem Windtürmchen |
| `alpen:Wolkenpost 20~reich` | −212, 130, −55 (R2) | −212, 129, −67 | Hohe Meridiankuppel mit Fensterband |

Beide Inseln sind oval, 768 × 768 Blöcke groß und mit Generator 88 dicht erschlossen. Die Warte wird nach dem Wegenetz platziert. Beide Bauanker, Drehungen und Pfadanschlüsse gelten auch mit allen zehn Alpenbauten. Die aktuelle Warte lässt sich mit `npm run scene -- wolkenbriefwarte --set seed=8` prüfen. Die Aufnahmen vom Schreibtisch zeigen auf Wolkenpost 8 das freie Fach (`--view briefpresse --set brief=leer`) und den gedruckten Brief (`--view briefpresse --set brief=gesiegelt`). [Prüfszene](../scenes/wolkenbriefwarte.ts) · [Entwurfsquellen](CLEAN_ROOM.md#wolkenbriefwarte)

| Doppelhaube mit Windtürmchen | Hohe Meridiankuppel |
| --- | --- |
| ![Wolkenbriefwarte mit zwei verschieden großen Hauben](szenenbilder/wolkenbriefwarte/doppelhaube.webp) | ![Meridiankuppel und geschützter Eingang vor dem Hochgrat](szenenbilder/wolkenbriefwarte/meridiankuppel.webp) |
| **Die beiden Messterrassen** | **Das Fernrohr unter der Kuppel** |
| ![Auskragende Plattformen in verschiedenen Höhen](szenenbilder/wolkenbriefwarte/terrassen.webp) | ![Blick vom Treppenaustritt zum Fernrohr und zum Meridianschlitz](szenenbilder/wolkenbriefwarte/kuppelsaal.webp) |
| **Schalenmesser und Windsack** | **Wolkenspiegel** |
| ![Windmesser auf der unteren Plattform](szenenbilder/wolkenbriefwarte/schalenmesser.webp) | ![Blauer Spiegel in seiner Fassung auf der oberen Terrasse](szenenbilder/wolkenbriefwarte/wolkenspiegel.webp) |
| **Freies Ausgabefach** | **Der gedruckte Wetterbrief** |
| ![Presse und freie Fläche zwischen Schreibrollen und Tinte](szenenbilder/wolkenbriefwarte/ausgabefach.webp) | ![Gesiegeltes Blatt neben der Briefpresse](szenenbilder/wolkenbriefwarte/wolkenbrief.webp) |

![Die Wetterstube mit Buchregalen, Arbeitstisch und Innentreppe](szenenbilder/wolkenbriefwarte/wetterstube.webp)

#### Wellenorgel am Schiefen Atem

In den **Sturmwerften** führen Planken vom Ufer in die Lotsenwache über dem Flachwasser. Seewärts liegen Kalkstufen und vergitterte Wellenkanäle. Über dem Schieferdach biegen sich die kupfernen Pfeifen zum Wasser hinaus. Am Spieltisch ziehst du mit **Rechtsklick** oder **K** einen Ton aus der Orgel. Von links nach rechts liegen Bordun (D), Terz (F) und Quinte (A). Spiele sie aufsteigend als Heimkehrsignal. Die umgekehrte Folge warnt nach der örtlichen Überlieferung vor einer wandernden Kiesbank. Jeder Tastendruck klingt bis zu 64 Blöcke weit.

Hinter den Hörbänken liegen die Koje der Hafenwache und eine Werkbank mit Zinnröhre. Die Truhe daneben enthält Sturmnieten und Zinn für Reparaturen. Die Wache erzählt, wie Lotsin Eske mit einem Blasebalg Kontakt zum anderen Ufer bekam.

| Natürlicher Seed | Insel | Mittelpunkt X, Y, Z | Pfeifen und Windwurf | Ingame-Bilder |
| --- | --- | --- | --- | --- |
| `sturmwerften:Schiefer Atem 3~reich` | 768 × 768, Oval | −258, 31, 56 | Sieben, Backbord, sechs Blöcke Ausladung | [Brandungsseite](szenenbilder/wellenorgel/sieben-pfeifen.webp) · [Spieltisch](szenenbilder/wellenorgel/spieltisch.webp) |
| `sturmwerften:Schiefer Atem 5~reich` | 768 × 768, Oval | −146, 31, −153 | Fünf, Steuerbord, drei Blöcke Ausladung | [Brandungsseite](szenenbilder/wellenorgel/fuenf-pfeifen.webp) · [Lotsenwache](szenenbilder/wellenorgel/lotsenwache.webp) |

Beide Inseln wurden mit Generator 87 und der Fundortdichte **Dicht erschlossen** geprüft. Die Szene lässt sich mit `npm run scene -- wellenorgel --set seed=3` oder `--set seed=5` nachstellen. [Prüfszene](../scenes/wellenorgel.ts)

#### Saatwerft am Keimkahn

Über dem Flachwasser hängt ein leuchtender Korb an einem lebenden Mangrovenast. Er weist die Wassertreppe zur Saatwerft. Unter dem blattförmigen Dach liegen zwei Kojen und ein Sortiertisch. Ein Bewohner pflegt die Nipa am Fenster, der zweite fischt vom Seitensteg. Die Ortschronik erzählt, wie Miene nach einem Sturm drei Keime im Boot ihres Bruders fand.

In der Truhe neben dem Sortiertisch liegen **vier Mangrovenkeime**. Nimm einen mit, geh durch den offenen Giebel zurück und folge dem kurzen Seitensteg auf den dort vertäuten Keimkahn. Setze den Keim auf die freie Schlickfläche neben der Nipa. Bei freiem Wuchsraum wächst an Bord eine Mangrove. Die übrigen Keime kannst du an einem anderen Ufer pflanzen.

| Seed | Größe und Form | Werftmitte (X, Y, Z) | Vom Eingang in die Stube gesehen |
| --- | --- | --- | --- |
| `mangroven:Wiegenfahrt~normal` | 512 × 512, Oval | 192, 31, 7 | Kahn links, zwei Keimwiegen, kurzer Dachbug |
| `mangroven:Wurzelpost~normal` | 512 × 512, Oval | −126, 31, 96 | Kahn rechts, eine Keimwiege, hochgezogener Dachbug |

![Wassertreppe, Keimkahn und die beiden hängenden Keimwiegen auf Wiegenfahrt](szenenbilder/saatwerft/wiegenfahrt/wasseranflug.png)

| Saatstube auf Wiegenfahrt | Bepflanzter Kahn auf Wurzelpost |
| --- | --- |
| ![Gärtner am Nipa-Beet, zwei Schlafkojen und die Saattruhe neben dem Sortiertisch](szenenbilder/saatwerft/wiegenfahrt/saatstube.png) | ![Die aus einem Keim gewachsene Mangrove im Kahn auf der Steuerbordseite der Werft](szenenbilder/saatwerft/wurzelpost/wasseranflug.png) |

Die ersten beiden Ansichten erzeugt `npm run scene -- saatwerft --size 1280x800`. Für den ausgewachsenen Baum verwende `npm run scene -- saatwerft --set fahrt=Wurzelpost --set beet=bewachsen --view wasseranflug --size 1280x800`. [Entwurf und Quellen](CLEAN_ROOM.md#saatwerft-am-keimkahn)

#### RMS Titanic am Ozeankai

Auf etwa jeder sechsten Insel mit normaler oder reicher Fundortdichte und mindestens 512 Blöcken Kantenlänge liegt ein Ozeandampfer am Kai, sofern die Küste einen Liegeplatz hergibt. Die Seed-Endung `~liner` macht jede Insel zum Ozeanhafen. Das Schiff ist im Maßstab ein Block je Meter gebaut: 269 Blöcke lang, 29 breit, zehn Decks vom Tankdeck bis zum Bootsdeck, vier Schornsteine und zwei Masten. Die Decks liegen vier Blöcke auseinander und sind damit höher als im Vorbild. So bleiben drei Blöcke Stehhöhe und unter den Deckenlampen zwei, im Speisesaal auf dem D-Deck und in den Maschinenräumen ein Block mehr. Es liegt mit der Backbordseite an einem Kai mit Schuppen, Gleis, Kränen und Pollern. Das Hafenbecken ist bis zwei Blöcke unter den Kiel ausgebaggert und zur See hin offen. Zwei Landgänge führen durch die Pforten im Rumpf auf das D- und das E-Deck. Jede Kabine und jeder Wirtschaftsraum hat eine Tür: Mammutbaum in der Ersten Klasse, Standardholz in der Zweiten und Birke in der Dritten und an Bädern und Pantrys. Die Teppiche der Salons und der Kabinen Erster Klasse liegen auf Eichenparkett. In Betten, Korbsesseln, Deckstühlen und auf den Bänken der Speisesäle kannst du dich [hinlegen und hinsetzen](spielhandbuch.md#kisten-türen-und-dekoblöcke).

Messingtafeln weisen den Weg durch das Schiff. Auf dem Bootsdeck liegen Kommandobrücke und Ruderhaus, Kapitänskajüte, Marconi-Funkraum und Turnsaal zwischen sechzehn Rettungsbooten. Die Große Treppe führt unter der Glaskuppel vom Bootsdeck bis zum E-Deck. An ihr liegen Gesellschaftssalon, Lese- und Schreibzimmer, Rauchsalon, Verandacafé, Café Parisien und das À-la-carte-Restaurant, auf dem C-Deck das Büro des Zahlmeisters und auf dem D-Deck Empfangssalon und Speisesaal der Ersten Klasse. Weiter unten folgen die Speisesäle und die Bibliothek der anderen Klassen, Kabinengänge, Hauptküche, Türkisches Bad, Schwimmbad, Squashhalle, Postraum und Laderäume. Auf dem Tankdeck stehen sechs Kesselräume, der Kolbenmaschinenraum, Turbinen- und Dynamoraum und der Wellentunnel hinter wasserdichten Schotttüren. Eine Leiter führt am Fockmast ins Krähennest.

![Der Dampfer von Steuerbord vor der Insel, die beiden vorderen Schornsteine unter Dampf](szenenbilder/titanic/steuerbord.webp)

| Kai mit Schuppen und Kran | Kohlenübernahme von Steuerbord |
| --- | --- |
| ![Backbordseite am Kai, davor der Schuppen mit Oberlichtern und der Kran am Vorschiff](szenenbilder/titanic/kai.webp) | ![Drei Kohlenleichter längsseits, die Schornsteine ohne Rauch](szenenbilder/titanic/steuerbord-kohle.webp) |
| **Kommandobrücke** | **Große Treppe auf dem A-Deck** |
| ![Steuerrad, Kompasshaus und zwei Brückentelegrafen vor der Fensterfront](szenenbilder/titanic/bruecke.webp) | ![Eichenstufen zwischen getäfelten Wangen, dahinter die Fenster der Promenade](szenenbilder/titanic/treppe.webp) |
| **Kabine der Ersten Klasse** | **Kabinengang auf dem C-Deck** |
| ![Eine Reisende liegt im Bett unter den Bullaugen, ein Reisender sitzt im Korbsessel auf dem grünen Teppich](szenenbilder/titanic/kabine.webp) | ![Getäfelter Gang mit zurückgesetzten Kabinentüren und Deckenleuchten](szenenbilder/titanic/kabinengang.webp) |
| **Speisesaal der Ersten Klasse** | **Bootsdeck** |
| ![Tische und gepolsterte Hocker auf dem gemusterten Boden des Speisesaals, darüber Deckenleuchten](szenenbilder/titanic/speisesaal.webp) | ![Gang zwischen dem Deckshaus und den abgedeckten Rettungsbooten, darüber die Schornsteine](szenenbilder/titanic/bootsdeck.webp) |

**Die Maschine anwerfen.** Im Hafen hält die Wache einen einzigen Kessel in Kesselraum 1 unter Dampf. Die Messingtafel neben dem Hauptabsperrventil nennt ihn, gezählt von Backbord. Entzünde seine drei Feuerungen durch Benutzen und öffne dann das Ventil. Aus dem dritten Schornstein steigt jetzt Rauch. Lies auf der Kommandobrücke den Befehl am Brückentelegrafen ab und stelle den Maschinentelegrafen auf dem Fahrstand im Maschinenraum auf dieselbe Fahrstufe. Öffne danach das Manövrierventil. An beiden Maschinen drehen sich die vier Kurbeln mit Pleuel und Kreuzkopf. Ein zweiter Griff an das Ventil hält sie wieder an. Solange etwas fehlt, nennt das Ventil den Grund.

**Der Tresor des Zahlmeisters.** Drei Messingtafeln tragen je ein Zeichen für das erste, zweite und dritte Tresorrad: Anker, Stern, Krone oder Steuerrad. Sie stehen im Krähennest, im Marconi-Funkraum und auf dem Achterdeck. Drehe die drei Räder über der Tresortür im Büro des Zahlmeisters durch Benutzen auf diese Zeichen und öffne die Tür. In der Kiste dahinter liegen Gold- und Silberbarren, zwei Saphire und ein Diamant.

Im Ruderhaus öffnet der Zug neben dem Steuerrad die Dreiklang-Dampfpfeife am ersten Schornstein. Die Schiffsglocken auf der Brücke und im Krähennest lassen sich anschlagen, und die wasserdichten Schotttüren des Tankdecks fahren beim Benutzen auf und zu.

**Die Besatzung.** Sieben Leute der Besatzung stehen an festen Posten und erklären ihren Teil des Schiffs. Sprich sie mit **Rechtsklick** an und wähle „Erzähl mir mehr.“, dann folgt Schritt für Schritt die nächste Auskunft, nach der letzten beginnt die Reihe von vorn.

| Posten | Wer dort steht | Was du erfährst |
| --- | --- | --- |
| Kommandobrücke | Kapitänin oder Kapitän | Seemannsgarn: 26 Geschichten von schachspielenden Kraken, höflichen Eisbergen und dem Papagei im vierten Schornstein. Jede kommt einmal, bevor sich eine wiederholt, und jeder Zuhörer hört zuerst eine andere |
| Ruderhaus neben dem Steuerrad | Erste Offizierin oder Erster Offizier | Seekarte mit **T**, Reichweite, direkte Häfen und Kurs ins offene Meer, Ankunft im Ruderhaus, Telegraf, Dampfpfeife und Glocken |
| Fahrstand im Maschinenraum | Leitende Ingenieurin oder Leitender Ingenieur | Die vier Schritte zum Anwerfen der Maschine und was das Manövrierventil meldet, wenn etwas fehlt |
| Kesselraum 1 | Heizerin oder Heizer | Hafenkessel, Feuerungen, Hauptabsperrventil und der Rauch aus dem dritten Schornstein |
| Büro des Zahlmeisters auf dem C-Deck | Zahlmeisterin oder Zahlmeister | Die drei Räder des Tresors und die Orte der drei Messingtafeln |
| Hinter beiden Rumpfpforten auf dem D- und dem E-Deck | Stewardess oder Steward | Wege zur Brücke, zur Maschine und zum Zahlmeister, Türen, Betten und Sitzmöbel |

Über den Köpfen zeigen Steuerrad, Zahnrad, Schlüssel und Glocke, wer zur Brücke, zur Maschine, zum Zahlmeister und zum Service gehört. Die Besatzung bleibt an ihrem Posten und vergibt keine Aufträge. Auch Grüße anderer Bewohner gehen nicht an sie.

**Ablegen, Überfahrt und Einlaufen.** Wer vom Ruderhaus zu einer [Fernreise](#zwischen-inseln-reisen) aufbricht, sieht das Schiff fahren. Die Dampfpfeife ertönt, und die Kamera steigt in gut drei Sekunden hinter die Brücke und nach Backbord über den Kai. Der Dampfer wird 30 Blöcke vom Kai abgeholt, nimmt Fahrt auf und dreht nach Steuerbord auf die offene See, bis der Seedunst die Insel verschluckt. Über dem leeren Liegeplatz schließt sich das Wasser. Kohlenleichter legen mit ab. Auf See zieht die Kamera vom Steuerbordbug um das Schiff bis über das Kielwasser. Drei Schornsteine rauchen, der Fahrtwind legt die Fahnen nach achtern, und Bugwelle und Kielwasser folgen dem Rumpf. Am Ziel kommt der Dampfer auf dem gespiegelten Kurs aus dem Dunst, verliert Fahrt und legt sich an den Kai. Die Pfeife meldet die Ankunft, und die Kamera senkt sich zurück ins Ruderhaus. Ablegen und Anlegen dauern je 16 Sekunden, die Strecke auf See je nach Entfernung 10 bis 26. **Überfahrt überspringen** kürzt alle drei Abschnitte ab.

| Ablegen | Ausfahrt |
| --- | --- |
| ![Der Dampfer hat sich vom Kai gelöst, zwischen Schiff und Kaimauer liegt offenes Wasser](szenenbilder/titanic/ablegen.webp) | ![Das Schiff läuft mit Bugwelle an Kai und Schuppen vorbei auf die offene See](szenenbilder/titanic/ausfahrt.webp) |
| **Überfahrt** | **Kielwasser** |
| ![Der Dampfer von Steuerbord auf offener See, drei Rauchfahnen wehen nach achtern](szenenbilder/titanic/ueberfahrt.webp) | ![Blick vom Achterschiff über das Schiff mit Bugwelle und hellem Kielwasser](szenenbilder/titanic/kielwasser.webp) |
| **Einlaufen** | |
| ![Der Dampfer kommt mit drei rauchenden Schornsteinen längsseits an den leeren Liegeplatz](szenenbilder/titanic/einfahrt.webp) | |

Während das Schiff fährt, sind die Bewohner der Insel ausgeblendet. Die Spitzen der Kranausleger, die über das Deck ragen, verschwinden mit dem liegenden Schiff. Liegt am Ziel kein Dampfer, senkt sich nur die Kamera zum Ankunftsort. Mit der Grafik-Engine **WebGPU (Prototyp)** fährt kein Modell: Die Kamera reist allein, und das Schiff bleibt am Kai liegen.

| Laufende Kurbeln im Maschinenraum | Rauch nach dem Öffnen des Hauptabsperrventils |
| --- | --- |
| ![Kurbelwange, Pleuelstange und Kreuzkopf einer Kolbenmaschine neben dem Fahrstand](szenenbilder/titanic/kurbeln.webp) | ![Drei Schornsteine mit dunklen Rauchfahnen, der vierte ohne Rauch](szenenbilder/titanic/schornsteine.webp) |
| **Kesselraum 1** | **Hafendunst am Kai** |
| ![Feuertüren der Kessel, im Hintergrund drei brennende Feuerungen und das rote Absperrventil](szenenbilder/titanic/kesselraum.webp) | ![Kaimauer und Dampfer unter grauem Dunst mit Rauchfahnen](szenenbilder/titanic/hafendunst.webp) |

Der Weltseed bestimmt Liegeplatz und Ausrichtung und verändert jedes Schiff ein wenig:

| Merkmal | Varianten |
| --- | --- |
| Hafenszene | **Kohlenübernahme** mit drei Leichtern längsseits und halb gefüllten Bunkern, **Einschiffung** mit dem Sonderzug am Schuppen oder **Dampf auf** mit Rauch aus den beiden vorderen Schornsteinen, brennenden Feuerungen und nur einem Kran |
| Kai | Gartenpflaster, Granitquader oder Beton, Schuppen aus Ziegel, rotem Ziegelverband oder Bernsteinklinker |
| Maschinenrätsel | Hafenkessel 1 bis 5, einer von vier Befehlen am Brückentelegrafen |
| Tresor | Kombination aus 64 Möglichkeiten und Ausgangsstellung der Räder |
| Bootsdeck | Bei sieben von zehn Schiffen hängt eines der sechzehn Boote für die Bootsprobe ausgeschwenkt außenbords |
| Einrichtung | Bänke, Liegestühle, offene oder geschlossene Schotttüren und Kohlenstand wechseln |

| Seed | Größe | Schiffsmitte (X, Y, Z) | Bug zeigt nach | Hafenszene |
| --- | --- | --- | --- | --- |
| `steppe:Hafen 9~reich~liner` | 512 × 512 | −103, 30, 94 | Norden | Dampf auf |
| `steppe:Hafen 4~reich~liner` | 512 × 512 | 146, 30, 22 | Süden | Kohlenübernahme |
| `steppe:Hafen 0~reich~liner` | 512 × 512 | −50, 30, −183 | Osten | Einschiffung |

Auf `steppe:Hafen 15~reich` liegt der Dampfer ohne die Endung `~liner` im Hafen, bei 512 × 512 Blöcken mit der Schiffsmitte bei −167, 30, 22.

![Schuppen aus rotem Ziegelverband und Betonkai auf Hafen 0, die Schornsteine ohne Rauch](szenenbilder/titanic/kai-einschiffung.webp)

Rauch steigt nur über geladenen Chunks auf. Die Fernansicht zeigt die Außenhaut des Schiffs ohne Innenräume. Die Unterwasserplatten des Rumpfs fallen nicht, damit der Dampfer auch ohne Festmacher schwimmt. Wo ein Teppich im Deck liegt, zeigt die Decke des Raums darunter dasselbe Muster.

Die Ansichten erzeugt `npm run scene -- titanic --view <name>`. Für Rauch und laufende Kurbeln verwende `--set maschine=laeuft`, für einen anderen Hafen `--set hafen=4`. Die Ansichten `ablegen`, `ausfahrt`, `ueberfahrt`, `kielwasser`, `einfahrt` und `festmachen` zeigen je einen Augenblick der Fernreise mit der Kamera der Überfahrt. [Prüfszene](../scenes/titanic.ts) · [Bauplan](../src/world/prefabs/island/parts/titanic/liner.ts) · [Entwurf und Quellen](CLEAN_ROOM.md#rms-titanic-am-ozeankai) · [Reisen mit dem Dampfer](#zwischen-inseln-reisen)

### Bergbau, Holz und Lava

Alle 30 Biome enthalten dieselben 17 mineralischen Rohstoffe. Die Adern liegen in unterschiedlichen Tiefen. Eisen, Kupfer, Zinn und Kohle findest du vergleichsweise nah an der Oberfläche. Diamant, Titan und Saphir liegen in der Tiefe unter Y = −118. Einzelne Biome haben reichere Vorkommen bestimmter Rohstoffe. Mit der Holzspitzhacke kannst du mit Eisen und Kupfer beginnen. Titan, Gold und Edelsteine erfordern eine Steinspitzhacke. Diamant-, Rubin-, Saphir-, Smaragd-, Opal- und Granatadern geben einzelne Edelsteine fürs Inventar.

Aus jedem Stamm entstehen drei Bretter seiner Holzart. Eiche, Birke, Lärche, Mammutbaum, Mangrove, Akazie, Zeder, Ahorn und Ebenholz haben eigene Farben und Maserungen. Die Holzart geht beim Herstellen auf Stäbe, Werkzeuggriffe, Werkbänke, Kisten, Bauteile und passende Dekorationen über. Verlangt ein Holzrezept Bretter und Stäbe, müssen beide aus derselben Holzart stammen. Die Varianten und Lava sind im Kreativkatalog verfügbar.

Vulkan, Basaltwüste und Aschelande erzeugen Lavabecken mit animierter Glut. Lava fließt langsam bergab und verteilt sich in freien Zellen. Beim Kontakt mit Wasser wird aus stehender Lava Obsidian. Fließende Lava erstarrt an tiefem Wasser zu Basalt und an flachem Wasser zu Naturstein. Im freien Bauen kannst du Wasser direkt auf eine anvisierte Lavazelle setzen. Im Sammelmodus verursacht Berührung Schaden. Erreicht die Gesundheit null, kehrst du mit deinem Rucksack zum Startpunkt zurück. [Prüfszene](../scenes/lavakanal.ts)

### Schmelzofen und Metallwerkzeuge

Baue den Schmelzofen aus acht Natursteinen an der Werkbank und platziere ihn. Rechtsklick oder **K** im Ziehmodus öffnet die Schmelzansicht. Kupfer, Eisen, Zinn, Silber, Gold und Titan ergeben je einen Barren pro Erz. Pro Barren verbrauchst du eine Kohle, für Titan zwei. Braunkohleflöze liegen dicht unter der Oberfläche und liefern denselben Brennstoff. Aus Feuerstein und einem Holzstab kannst du an der Werkbank einen Feuerstarter herstellen. Die Barren landen im Rucksack.

Schmiede an der Werkbank aus Kupfer-, Eisen- oder Titanbarren und zwei Holzstäben eine Spitzhacke, Axt oder Schaufel. Spitzhacke und Axt brauchen drei Barren, die Schaufel einen. Metallwerkzeuge bauen schneller ab als Steinwerkzeuge. Titan ist die schnellste Stufe.

### Wetter, Himmel und Umgebungseffekte

Eine Wetterphase dauert 6 Minuten und 24 Sekunden. In den ersten 56 Sekunden geht die bisherige Wetterlage in die nächste über. Bei automatischem Wetter folgen immer unterschiedliche Wetterlagen aufeinander. Deine manuelle Auswahl im Adminmenü bleibt dagegen bestehen.

Im Birkenhain, im Herbstwald, im Smaragdtal und auf gemäßigten Inseln tanzen beim **Blütenregen** Blütenblätter zwischen den Tropfen. An den Mondseen und in der Perlenlagune glitzert der **Perlnebel**. In polaren und alpinen Regionen zieht **Eiskristallnebel** auf. Auf Vulkaninseln, in der Basaltwüste, in den Aschelanden und im Rotbruch weht **Funkenwind** mit feiner Asche.

Das Wetter wechselt automatisch. Das HUD zeigt die aktuelle Lage. Möglich sind unter anderem klarer Himmel, leichte oder dichte Bewölkung, Nebel, leichter und starker Regen, Monsun, Gewitter und Schnee. Die Muster mischen Nebelregen, Schneeregen, Schneestürme und Monsungewitter. 21 Klimaprofile stimmen Wetter, Himmel und Effekte auf die Biome ab. Die Farben für Horizont, Tageslicht und flaches Wasser richten sich ebenfalls nach dem Biom. Küsten bekommen häufiger Gischt und Sturm, Tropen bringen Perlmuttwolken und Monsun, kalte Inseln Schnee, Eiskristalle und Nebensonnen. Auf trockenen Inseln kommen Hitzedunst und Sandstürme vor.

Schneefall überzieht freie Böden, Felsflächen und Dächer mit einer sichtbaren Schneedecke. Im natürlichen Wetterverlauf wächst sie über mehrere Sekunden und taut nach dem Schneefall langsam ab. Überdachte Böden bleiben frei. Die Schneedecke ist ein Grafikeffekt.

Dichte, Farbe und Ausdehnung des Nebels folgen Klima, Wetterlage und Höhe des Betrachters. Detailblöcke, Fernlandschaft, Wasser und Himmel gehen am Horizont ineinander über. Ferne Lichtpunkte verblassen stärker als große Silhouetten. Wind bewegt den Bodennebel über natürlichem Gelände und Wasser, auch in entfernten Tälern und Buchten. [Nebel-Prüfszene](../scenes/biom-nebel.ts)

Der Wind bewegt Gras und Wolken und beeinflusst die Niederschlagsrichtung. Regen erzeugt Ringe auf Wasser und dunkelt Boden im Freien ab. Auf flachen Stellen glänzt die Nässe, und auftreffende Tropfen erzeugen kurze Ringe. Nach dem Regen trocknet die Oberfläche allmählich. Dächer und Gelände fangen sichtbaren Niederschlag ab und dämpfen die Wettergeräusche. Die Wassermenge ergibt sich aus den Wasserzellen. Donner folgt dem Blitz mit kurzer Verzögerung. Wettergeräusche verwenden die allgemeine Lautstärkeregelung und Stummschaltung.

Bei klarem Himmel sind nachts mehr Sterne sichtbar. In manchen Nächten leuchten die Milchstraße, Sternschnuppen, silberblaue Nachtwolken, ein Mondhalo oder ein Kupfermond. Grüne und violette Polarlichter erscheinen häufiger über kalten Biomen. Einige Sonnenuntergänge färben den Himmel violett-orange oder goldfarben. Alle Spieler derselben Mehrspielerinsel sehen dieselben Himmelsereignisse. Beim erneuten Beitritt übernimmt der Browser den aktuellen Inselstand.

Umgebungseffekte wie Bodennebel, Glühwürmchen oder Leuchtsporen wechseln in eigenen Phasen. Mit **Keine Umgebungseffekte** bleiben Niederschlag und andere Wettereffekte aktiv. [Atmosphären-Prüfszene](../scenes/insel-atmosphaere.ts)

Über Rotbruch können tagsüber dunkle Wolken im **Schwefelhimmel** und nachts kupferrote **Glutnächte** aufziehen. **Ascheregen**, **Rotstaubsturm** und **Glutgewitter** treiben Asche mit dem Wind. Das Glutgewitter bringt außerdem Blitze und glimmende Funken ohne Regen. Wenn Funkenflug aktiv ist, steigen über offener Lava in der Umgebung zusätzliche Funken auf. Dächer schützen vor Asche. Die Effekte sind auch im Adminmenü auswählbar.

In Nebelkrone ziehen **Grabdunst** und **Moorböen** auf. **Irrlichter** schweben bodennah, vor allem in der Dunkelheit. Der **Grablichthimmel** zieht grünviolette Wolkenbänder über die Insel. Bei einer **Sonnenfinsternis** dimmen Gelände und Wasser zusammen mit dem Himmel ab. Wetter, Himmel und Effekte kannst du einzeln im Adminmenü wählen.

Über einem Ozeankai liegt **Kohlenrauch**. Auf Schiff und Kai treiben Rußflocken, die Luft ist dunstig und der Himmel matter. Der Dunst verliert sich bis 96 Blöcke hinter dem Kai, und schwereres Wetter bleibt unverändert. Inseln mit der Seed-Endung `~liner` liegen an manchen Tagen ganz unter **Hafendunst · Kohlenrauch**. Das Muster ist im Adminmenü wählbar. [Dampfer am Ozeankai](#rms-titanic-am-ozeankai)

### Spielgeräusche

Schritte und Landungen richten sich nach dem Block unter dem Fuß. Auf jedem der 18 Untergründe und Bodenzustände gibt es vier Schrittvarianten. Die beiden zuletzt gehörten Varianten dieses Bodens bleiben beim nächsten Schritt aus der Auswahl. Beim Gehen hörst du alle 1,8 Blöcke einen Schritt, beim Sprinten alle zwei Blöcke. Auf einer Wiese raschelt das Gras, auf Kies rollen kleine Steine nach und auf dem Steg klingen die Bretter hohl. Teppiche dämpfen den Tritt, selbst wenn darunter Stein liegt. Bei Regen ändern sich die Geräusche auf Gras, Erde, Kies, Sand und Fels. Nasse Dielen und Metall behalten ihren eigenen Klang. Überdachte Stellen verwenden keinen Wetterschnee, am Wasserrand kann Sand auch ohne Regen feucht sein. Dünner Schnee lässt den Untergrund noch hörbar, eine dicke Schicht dämpft ihn. Eis, Schneematsch und tatsächlich flaches Wasser haben eigene Aufnahmen. Beim Eintauchen hörst du einen kräftigeren Schwall als beim Waten.

Bei Holz und Stein hörst du am Klang, ob du den Block anschlägst, zerbrichst oder setzt. Beim Öffnen und Falten des Gleitschirms raschelt das Segeltuch. Im Kampf klingen entfernte Treffer dumpfer. Unter Wasser werden auch Klingen und Explosionen gedämpft.

Wenn ein Kampf beginnt, knurren oder bellen Dämmerwolf und Reifwolf. Borstenkeiler und Urkeiler schnauben. Die Frostpranke hat einen eigenen Bärenruf. Wichte, Schrate und Kolosse teilen sich ein kehliges Brüllen. Pro Stimme wechseln sich zwei Rufe ab. Elitegegner und Bosse klingen tiefer und kräftiger.

Im Haus hörst du die Tropfen auf dem Dach. Das Regenrauschen von draußen wird gedämpft. An Küsten und auf Überfahrten ist Brandung hörbar. An brennenden Lagerfeuern wechseln die Umgebungsgeräusche. Lautstärke und Stummschaltung findest du im Pausenmenü. [Audioquellen](../public/licenses/AUDIO-CREDITS.txt)

Unter der Erde hört das Spiel den Raum um dich ab. Wasserfälle rauschen, Rinnsale plätschern, Lava brodelt und in großen Hallen zieht der Wind. Dazu kommen einzelne Laute aus wechselnden Richtungen: Tropfen, rieselnde Steinchen, Fledermäuse, knackendes Eis, platzende Lavablasen, ein fernes Ächzen und tief unten ein Grollen im Fels. Wie oft sie zu hören sind, hängt von Größe, Tiefe, Wasser, Eis und Lava ab. Gänge antworten mit kurzem Hall, Berghallen klingen gut vier Sekunden nach. Schritte und Schläge hallen mit. Keller und Metro bleiben davon unberührt. Alle Höhlenklänge entstehen [im Spiel](../src/game/sound/cave/cave-audio.ts).

Browsercraft lädt Sounds in Leerlaufphasen vor und decodiert sie nach der ersten Spielinteraktion einzeln. Der Produktionsbuild legt die komprimierten Dateien nach Asset-Version im Browsercache ab. Falls der Browser diesen Speicher sperrt, greift der normale HTTP-Cache. Bei Stummschaltung oder in einem verborgenen Tab pausiert das Vorladen.

### Biommusik

In der Standardkonfiguration liegt die Inselmusik im privaten S3-Speicher. Der Spielserver liest die Titelliste des aktuellen Bioms und reicht den ausgewählten MP3-Stream samt Byte-Ranges an den Browser weiter. Unter **Audio → Musik** lässt sich die Lautstärke separat einstellen. Bei einem Erfolg, einer Angriffswarnung oder einer Niederlage wird die Musik kurz leiser und kehrt von selbst zur gewählten Lautstärke zurück. Für diese Serverroute gilt im WatchYT-only-Modus dieselbe Anmeldung wie für das Spiel.

Unter der Erde übernimmt nach fünf Sekunden eine eigene Musik, draußen kehrt der Titel der Insel nach vier Sekunden zurück. Sie ist nicht aufgenommen, das Spiel [komponiert](../src/game/sound/score/underground-score.ts) sie laufend. Fünf [Stimmungen](../src/game/sound/score/moods.ts) folgen dem Ort: **Stein** in gewöhnlichen Gängen, **Halle** mit Hörnern in großen Berghallen, **Grotte** mit Harfe am Wasser, **Kristall** mit Glasklängen bei Kristallen und Eis, **Abgrund** mit tiefem Puls an Lava und ganz unten. Das Motiv wird immer wieder neu erfunden, kein Durchlauf gleicht dem anderen. Der Musikregler gilt auch hier.

Im Pausenmenü, im Inventar und auf der Inselkarte pausiert der laufende Titel. Sobald du weiterspielst, setzt die Musik an derselben Stelle wieder ein. Wenn du den Ton stummschaltest oder den Browser-Tab wechselst, bleibt die Wiedergabeposition ebenfalls erhalten.

`python3 -B tools/soundtrack/generate.py --cutoff <ISO-Zeit-mit-UTC-Offset>` erzeugt und prüft mit dem lokalen Music Generator und YuE2 3B BF16 sechs Instrumentalstücke pro Biom. Dafür müssen der Music-Generator-MCP und FFmpeg verfügbar sein. Der Lauf lässt sich im selben Ausgabeordner fortsetzen. Exportiere fertige Songs aus der App als `source/<Song-ID>.mp3` im Ausgabeordner. Der Lauf prüft diese MP3s und trägt sie in den Katalog ein. Für Ersatzkandidaten wähle die Slots mit wiederholtem `--slot` (etwa `--slot vulkan-03`) und einen separaten Ausgabeordner unter `.soundtrack/`. Höre den Ausklang vor der Übernahme in den Spielkatalog ab. Jeder Auftrag und jede exportierte MP3 sind auf höchstens 360 Sekunden begrenzt. Starte für einen befristeten Lauf zuerst `tools/soundtrack/stop.py` mit derselben Frist als unabhängigen Dienst. Er beendet wartende und laufende Browsercraft-Aufträge über den MCP.

`.soundtrack/` ist der lokale Exportordner und bleibt außerhalb von Git und Container-Images. Setze lokal `WUERFELWILD_SOUNDTRACK_LOCAL_DIR=.soundtrack`, damit der Spielserver Kataloge und MP3s aus diesem Ordner streamt. Die sechs Slots gehören zur Morgendämmerung, Inselankunft, Rückkehr zum Startpunkt, zu Erfolgen, Wetterwechseln und zum Einbruch der Nacht. `npm run soundtrack:upload` veröffentlicht die Playlists in S3. Mit `npm run soundtrack:upload -- --biome alpen` lässt sich ein einzelnes Biom mit sechs fertigen Stücken übertragen. Das Kommando schreibt die Titelliste erst nach den sechs MP3s.

Der Spielserver und der Upload nutzen `WUERFELWILD_SOUNDTRACK_S3_BUCKET`, standardmäßig `WUERFELWILD_S3_BUCKET`. `WUERFELWILD_SOUNDTRACK_S3_PREFIX` hat den Standardwert `wuerfelwild/soundtrack/v1`. Optional setzt `WUERFELWILD_SOUNDTRACK_S3_ENDPOINT` einen eigenen Endpoint. Ansonsten gelten Endpoint und Region der S3-Konfiguration für Spielstände. Der Spielserver braucht Lesezugriff auf das Musikpräfix, das Upload-Kommando zusätzlich Schreibzugriff. Vite reicht Musik-Anfragen an den Spielserver weiter. Ohne Bucket liefert der Spielserver leere Titellisten.

#### Soundtrack aus GitHub Raw

Der [Browsercraft Soundtrack](https://github.com/frankhildebrandt/browsercraft-soundtrack) enthält die ausgewählten MP3s, ihre Generierungsdaten und einen statischen Katalog pro Biom. Während das Repository privat ist, bleibt `VITE_SOUNDTRACK_BASE_URL` für Spiel-Builds ungesetzt. Der Client nutzt dann weiterhin `api/soundtrack/`.

Sobald der ausgewählte Commit öffentlich lesbar ist, baust du den Client mit der gewünschten Soundtrack-Version:

```sh
VITE_SOUNDTRACK_BASE_URL=https://raw.githubusercontent.com/frankhildebrandt/browsercraft-soundtrack/157e3d2c1580a5424c633af6c06139b3cd0fb35a/ npm run build
```

Beim Docker-Build lässt sich dieselbe URL mit `--build-arg VITE_SOUNDTRACK_BASE_URL=…` setzen. Der Browser liest direkt `<biom>/catalog.json` und `<biom>/<track-id>.mp3`. Die URL ist Bestandteil des öffentlichen Client-Bundles und enthält ausschließlich die Basisadresse. Ein eigener statischer Host kann dieselbe Verzeichnisstruktur ausliefern. Bei einer anderen Origin müssen Katalog und MP3 den Spielursprung per CORS zulassen.

Für eine neue Soundtrack-Version exportiere die aktuellen Biom-Kataloge in einen lokalen Checkout des Soundtrack-Repositorys:

```sh
python3 -B tools/soundtrack/export_repository.py ../browsercraft-soundtrack --source .soundtrack
```

Der Export liest die Music-Generator-Datenbank schreibgeschützt. `--database <pfad>` wählt eine andere Datenbank. Pro Biom werden die sechs im Katalog ausgewählten Dateien anhand ihrer Prüfsumme geprüft und ihre Generierungsdaten über die Song-ID zugeordnet. Prüfe den Diff im Soundtrack-Checkout vor dem Commit. Die Commit-ID im nächsten Client-Build bestimmt, wann neue Musik ins Spiel kommt.

## Bauteile für Insel-Prefabs

Dachprofile, Mauerfelder und Innenausbau lassen sich mit denselben lokalen Koordinaten wie Stege und Treppen platzieren. Materialschlüssel, Anschlussmaße und gerenderte Beispieltafeln stehen im [Prefab-Toolkit](prefab-toolkit.md).

### Wohnen und Handel im Violetten Kranz

Der Violette Kranz hat je nach Inselgröße einen Ost-West-Durchmesser von **128, 256 oder 512 Blöcken**. Auf dem kleinen Deck liegen Markthalle, Brunnenhof, Sternwarte und Tresor um einen niedrigen Palast. In den größeren Städten bestimmt der Seed die Lage und Breite der Grundstücke. Die Häuser halten Abstand zum Torweg, zu den Nachbarn und zu den öffentlichen Plätzen. Zwischen den Häusergruppen am Rand gelangt man an die Ringmauer. [Gesamtansicht des kompakten Kranzes](szenenbilder/violetter-kranz/0/kranz.png)

Eine Wohnstube hat ein Bett unter dem Baldachin, der Laden eine Warentheke. In der Backstube stehen Ofen, Vorratskisten und ein Arbeitstisch mit Brot. Die Kartenstube hat Sitzplatz und Kartenpult. Freistehende Wohnhäuser haben unten eine Küche und oben Schlafplätze. In den runden Türmen verbindet eine Leiter die Lese- und Kartengeschosse. Die Stadt meldet Lebensmittelhandel, Kuriositätenhandel und Gastwirtschaft für die NPC-Verteilung an. [Backstube am Mauerring](szenenbilder/violetter-kranz/innen/backstube.png)

Das Bett entsteht an der Werkbank aus zwei Brettern und einem Block Leinwand. Ein Platzieren belegt zwei benachbarte Zellen in Blickrichtung. Wer eine Hälfte abbaut, nimmt das ganze Bett auf.

Innenansichten aus dem Spielrenderer · [Wohnstube](szenenbilder/violetter-kranz/innen/wohnstube.png), [Ladentheke](szenenbilder/violetter-kranz/innen/laden.png), [Lesesaal](szenenbilder/violetter-kranz/innen/lesesaal.png) und [Gegenblick zur Laterne](szenenbilder/violetter-kranz/innen/ladenlicht.png).


### Königspalast

Vom Südportal führt der Weg durch die Schatzrotunde zum Königssaal. Auf zwei Marmorstufen steht der mit violettem Hofbrokat gepolsterte Thron. Durch die offenen Arkaden gelangt man im Westen zu den Lesepulten und im Osten zur Festtafel. Über den Zinngedecken, Brotlaiben und Krügen hängen Leuchter von den Querbalken.

[Königssaal](szenenbilder/violetter-kranz/innen/koenigssaal.png) · [Thron](szenenbilder/violetter-kranz/innen/thron.png) · [Bankettsaal](szenenbilder/violetter-kranz/innen/bankettsaal.png) · [Lesesaal](szenenbilder/violetter-kranz/innen/lesesaal.png)

In Häusern, Hallen und Speichern führt eine Leiter an der Rückwand durch die Zwischendecken. Stadttürme haben darüber Arbeitskammern mit Büchern, Fläschchen oder Kartenpult. Die ebenerdigen Magiertürme an Ring, Palast und Landung beherbergen Wachstuben mit Sitzbank, Vorratskiste und Hängelaterne. Die Spitzen auf den Dächern bilden den Dachschmuck.

## Totemstadt

Bei der Standortwahl der Totemstadt bleibt die zentrale Startlichtung von 21 × 21 Blöcken frei. Das gilt auch für die Zugangsbrücke und für Ersatzstandorte beim Anschluss an das Wegenetz.

## Geschichten der Inselbewohner

Jedes der 56 Inselbiome hat eine eigene Geschichte. Im Gespräch hören Spieler die mündliche Überlieferung und können das Buch des Bioms aufschlagen. In der Perlenlagune geht es um Adas schiefe Perle, einen verschwundenen Beleg und die Frage, wem der Hof der Perlfischer gehört. Die Menschen an den Schauplätzen erinnern sich an Details, die im Buch fehlen. Auch an verlassenen Orten lässt sich die Ortschronik über die Inselkarte lesen.

### Eine Biomgeschichte weiterschreiben

In [perlenlagune.ts](../src/game/npcs/lore/biomes/perlenlagune.ts) stehen unter `stories` die NPC-Erzählungen, unter `book` der Titel und die einzelnen Buchseiten und unter `quests` die möglichen Aufträge. Die anderen Biome folgen im selben Verzeichnis dem gleichen Aufbau. Eine weitere Buchseite oder NPC-Erzählung wird als zusätzlicher Text in die jeweilige Liste eingetragen.

Jeder Auftrag hat eine feste, innerhalb der Insel eindeutige Journal-ID. Für neue Loreaufträge sind `q100` bis `q999` vorgesehen. Die ID bleibt bei Textänderungen erhalten. `prefab` verweist auf die vollständige Design-ID, `question` ist die Frage des Hafenmeisters. Bei regionalen Fundorten gehört der Präfix `regional-` zur Design-ID. Ein Folgeauftrag steht nach seinem Vorgänger und nennt dessen ID in `after`. Auf der generierten Insel müssen die benötigten Orte vorhanden sein. Der nächste Auftrag erscheint für jeden Spieler erst nach der Abgabe seines Vorgängers.

Das [Perlfischerhaus mit Ausguck](../src/world/prefabs/island/definitions/regional/perlenlagune/waterfront.ts) zeigt, wo die Ortsüberlieferung steht. `lore.stories` gehört zum Prefab selbst. Die Karte zeigt diese Texte vor Ort, und Bewohner des Gebäudes können sie im Gespräch erzählen.
