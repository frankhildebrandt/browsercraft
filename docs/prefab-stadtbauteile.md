# Stadtbauteile und Einrichtung

Die Totemstadt und der Violette Kranz liefern Bauteile für fremde Grundrisse. Ein Zeltdach passt damit auch auf einen Marktstand, der achteckige Lesekreis in eine Bibliothek und die Sternwartenkuppel auf eine kleine Werkstatt. Der [Grundkatalog](prefab-toolkit.md) enthält die Anschlüsse für Dächer, Wände, Böden, Treppen und Brücken.

![Lodgedächer und Lodgeschale, Magierhelm, Zitadellenmantel, Sternwarte, Marktdach, Fensterfassade, Mosaik und Portalrahmen](szenenbilder/prefab-toolkit/totem-und-zitadelle.png)

## Totemstadt

Für einen Neubau zuerst den Boden platzieren, dann die Wand am ersten freien Block und schließlich das Dach auf Traufhöhe. Für alle drei Bauteile gilt dieselbe Grundfläche. `radius` schließt zwei Blöcke Dachüberstand ein. `ridge: 0` ergibt einen Zentralbau, ein positiver Wert verlängert den First in beiden Z-Richtungen. Der Eingang liegt an der positiven Z-Seite.

```ts
const lodge = { radius: 6, ridge: 3 }
p.place(lodgeFloor, [0, 0, 0], { ...lodge, border: Block.PaintedCedar })
p.place(lodgeWalls, [0, 1, 0], { ...lodge, height: 6, skin: 'natural' })
p.place(lodgeRoof, [0, 4, 0], { ...lodge, skin: 'russet', accent: 'teal', smokeFlap: true })
```

Der Dachschlüssel `skin` wählt Naturhaut, Rötel oder Petrol. `accent` setzt eine zweite Hautfarbe in wiederkehrende Bahnen. Gratspitzen, Gratfüße und geneigte Flächen wechseln passend zu ihren gemeinsamen Eckhöhen. Die Rauchkrone öffnet den First und hebt den umliegenden Dachrand an. Die bestehende Totemstadt verwendet dieselben drei Bauteile.

## Violetter Kranz

| Maßstab | Bauteile | Platzierung |
|---|---|---|
| Dach | `mageRoof`, `citadelMantle`, `observatoryRoof`, `marketCanopy` | Mittig platzieren. Bei der Markise ist der Ursprung am First, bei den anderen am untersten Dachkurs. Die Sternwarte bringt ihre beiden Messingringe mit. |
| Detail | `violetFacade`, `readingCircle`, `violetDormer`, `violetCornerTurret`, `leyArch` | Die Fensterfassade läuft ab Ursprung nach +X. Lesekreis und Portalbogen sitzen mittig. Die Gaube beginnt an ihrer Unterkante. |
| Traditionelle Dachkurse | `violetGable`, `violetPyramid` | Zeichenfunktionen mit expliziten Koordinaten für Straßengiebel und quadratische Turmspitzen. |
| Gebäude | `violetStreetHouse`, `violetHall`, `violetTower`, `violetKeep` | Für das Straßenhaus stehen Haus, Halle, Turm, Kapelle und Speicher zur Wahl. Haus und Festhalle beginnen an ihrer kleinsten X/Z-Ecke. Magierturm und Zitadelle stehen mittig. |
| Stadtplatz und Sondergebäude | `violetPlaza`, `violetWard` | Mittige Platzanlage, Sternwarte oder Tresor mit Inventar. `kind` ist beim Sondergebäude `observatory` oder `vault`. |
| Stadtanlage | Schwebefundament, bewohnter Mauerring, Landetürme, Promenade, Marktstand, Brunnen, Arkane Viertel und Leyschrein | Der [Stadt-Einstieg](../src/world/prefabs/island/parts/toolkit/violet-city.ts) bündelt die Generatoren mit ihren ursprünglichen Gelände- und Seedparametern. `violetCity(128)` liefert die vollständige Stadtdefinition für die kleinste Stadtgröße. |

Bei der Zitadelle steuern `radius` und `tower` die Größe und die Turmvariante. Für das Originalmaß der kleinen Stadt eignet sich etwa `{ radius: 21, tower: 'Zwilling' }`. Die fünf Straßenhaustypen verwenden quadratische Grundstücke ab Größe 16. Der einzeln gesetzte Leybogen ist ein Architekturelement. Für tatsächliche Reisen zwischen Insel und Stadt verwendet der Generator den Leyschrein mit Runen, Torstein und Zielpunkt.

## Zusätzliche Wand- und Bodenvarianten

![Je zehn zusätzliche Wand- und Bodenpaletten aus Totemstadt, Zitadelle, Wurzelkloster, Eisfestung, Rotbruch und Fjordland](szenenbilder/prefab-toolkit/wand-und-bodenvarianten.png)

| Ursprung | Wandrezepte | Bodenrezepte |
|---|---|---|
| Totemstadt | `rawhide`, `dyedHide` | `cedarLodge`, `bluff`, `hideRug` |
| Violetter Kranz | `mageTower`, `violetCurtain`, `vaultWard`, `observatory` | `leyAvenue`, `readingRoom`, `starChart`, `arcaneVault` |
| Wurzelkloster | `monastery` | `cloister` |
| Eisfestung | `iceKeep` | `frostHall` |
| Schlackenfort und Fjordhallen | `slagFort`, `fjordHall` | `kiln` |

Die sechs Wandmuster sind mit allen 24 Wandrezepten kombinierbar. `lattice` zeichnet zwei gegenläufige Diagonalen. `pilasters` setzt vorstehende Pfeiler und braucht einen zusätzlichen Block Platz auf der lokalen +Z-Seite. Für ein verwittertes Klosterdach steht auch der im Wurzelkloster verwendete `slateGable` mit optionalem Einbruch (`breach`) im Toolkit bereit.

Für alle 22 rechteckigen Bodenrezepte gibt es sieben Verlegemuster. Ergänzend zu Randfries, Schachbrett und Streifen erzeugen `diamonds` zentrierte Rauten, `rings` verschachtelte Randlinien, `chevrons` Winkelbänder und `cross` zwei sich kreuzende Bahnen. Bei kleinen Zimmern liest sich das Kreuz am deutlichsten. Mehrere Rauten oder Ringe kommen auf größeren Hofflächen zur Geltung.

## Einrichtung aus Einzelstücken

![Holzstuhl, Hocker, Polsterbank, drei Tischtypen, vier Theken, Bücherregal und Trennwand mit Durchgang](szenenbilder/prefab-toolkit/einrichtung.png)

| Bauteil | Auswahl und Anschluss |
|---|---|
| `seat` | Einzelner Holzstuhl (`wood`), Flechthocker (`wicker`) oder Polsterbank (`padded`). |
| `table` | Esstisch, Werkbank oder Kartentisch über `dining`, `work` oder `charts`. Mit `length` mehrere Elemente zu einer Reihe verbinden. |
| `counter` | Theke mit frei wählbarer Länge, Oberfläche für Gasthaus, Markt, Archiv oder Schmiede. Optional einen Krug, eine Waage, eine Laterne oder eine Linse aufsetzen. |
| `bookcase` | Bücherregal mit eigener Breite und Höhe. Als Wandregal oder freistehenden Raumteiler setzen. |
| `partition` | Gerade Innenwand mit frei wählbarem Wandblock und optionalem Durchgang. Dessen Anfang, Breite und lichte Höhe sind unabhängig einstellbar. |

Die Möbel beginnen am ersten freien Block über dem Fußboden. Theken, Tische, Regale und Trennwände laufen nach +X. Eine Vierteldrehung richtet sie nach +Z aus. Die Stadtinterieurs verwenden Sitzmöbel, Tische, Regale, Trennwände und Schanktheken direkt aus dem Toolkit.

```ts
p.place(partition, [-3, 1, -2], {
  width: 7, height: 4, finish: Block.WoodPaneling,
  passage: { start: 2, width: 2, height: 3 },
})
p.place(counter, [-3, 1, 0], { length: 4, finish: 'market', object: 'scale' }, 1)
p.place(table, [1, 1, 2], { kind: 'dining' })
p.place(seat, [2, 1, 2], { finish: 'wicker' })
```
