import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'

/** The silhouette follows the local story. The tallest pile sometimes bears a travelling light. */
function cairns(piles: [x: number, z: number, height: number][], cap: number, detail: (p: IslandPrefab) => void) {
  return (p: IslandPrefab, { accent }: OutpostSpec) => {
    const tallest = Math.max(...piles.map(([, , h]) => h))
    const lamp = p.appearance('Bekrönung', ['Weglicht', 'Offene Kuppe']) === 'Weglicht'
    for (const [x, z, h] of piles) {
      p.post(x, 0, z, p.palette.stone)
      p.box(x, 1, z, x, h, z, accent)
      p.cell(x, h + 1, z, lamp && h === tallest ? p.palette.light : cap)
    }
    detail(p)
  }
}

export const markers: readonly OutpostSpec[] = [
  {
    id: 'outpost-1', name: 'Steinmann der Heimkehrenden', kind: 'Mal', span: 3,
    floor: B.MossCobble, accent: B.Granite, loot: Item.StormRivet,
    story: 'Für jede Heimkehrerin lag ein Kiesel in der Mulde. Als abends einer fehlte, brach die Familie wieder auf. Unter der Kuppe fanden sie die Schwester mit verstauchtem Fuß.',
    build: cairns([[2, 0, 3], [3, 0, 1], [2, 1, 1]], B.SurveyStone, p => {
      p.post(3, 0, 1, B.MossCobble)
      p.cell(3, 1, 1, B.StonePlanter)
      p.post(2, 0, -1, B.Granite)
      p.cell(2, 1, -1, B.CarvedKeystone)
    }),
  },
  {
    id: 'outpost-2', name: 'Zwillinge am Saumpfad', kind: 'Mal', span: 5,
    floor: B.SpringLoam, accent: B.Limestone, loot: Item.CliffCapers,
    story: 'Bei Nebel spannte die Säumerin ein rotes Tuch zwischen die beiden Köpfe. Jeder, der darunter hindurchging, knüpfte einen Faden an den Saum.',
    build: cairns([[-2, 0, 4], [2, 0, 4], [-3, 0, 2], [3, 0, 2]], B.CanvasOchre, p => {
      p.box(-1, 5, 0, 1, 5, 0, B.RussetHide)
      p.cell(0, 4, 0, B.HideFringe)
      for (const x of [-2, 2]) {
        p.cell(x, 2, 0, B.HoneyClinker)
        p.cell(x, 4, 0, B.CarvedKeystone)
        p.post(x, 0, 1, B.LimestoneAshlar)
        p.lantern(x, 1, 1)
      }
    }),
  },
  {
    id: 'outpost-3', name: 'Zählmauer der Brenner', kind: 'Mal', span: 3,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.GreyBarley,
    story: 'Nach jedem Brand setzte der Lehrling einen Ziegel auf die Reihe. Der letzte ist glasiert. Da durfte er zum ersten Mal selbst den Ofen öffnen.',
    build: cairns([[2, -2, 1], [2, -1, 2], [2, 0, 3], [2, 1, 4], [2, 2, 5]], B.GlazedTerracotta, p => {
      p.post(3, 1, 1, B.FlemishBrick)
      p.post(3, 1, 2, B.FlemishBrick)
      p.cell(2, 1, 1, B.Furnace)
      p.cell(3, 2, 2, B.CeramicJug)
      p.cell(2, 3, 2, B.GlazedTerracotta)
    }),
  },
  {
    id: 'outpost-4', name: 'Moosrücken', kind: 'Mal', span: 5,
    floor: B.MossCobble, accent: B.MossCobble, loot: Item.Dewcaps,
    story: 'Die grüne Linie zeigt, wie hoch der Schnee im Frühling stand. Seit der Tauwetterflut setzt niemand mehr sein Zelt auf die tiefe Seite.',
    build: cairns([[-2, -1, 1], [-3, -1, 2], [-3, 0, 2], [-3, 1, 2], [-2, 1, 1], [-4, 0, 3]], B.GlowMoss, p => {
      p.post(-2, 0, 0, B.FjordShingle)
      p.cell(-2, 1, 0, B.DewcapPatch)
      p.box(-3, 2, -1, -3, 2, 1, B.Moss)
      p.cell(-4, 3, 0, B.SnowyGranite)
    }),
  },
  {
    id: 'outpost-5', name: 'Schattenmaß der Mittagsrast', kind: 'Mal', span: 7,
    floor: B.Granite, accent: B.Granite, loot: Item.SnowLichen,
    story: 'Sobald der Schatten des hohen Steins die niedrige Reihe berührt, legen die Feldleute ihre Arbeit nieder. An Regentagen entscheidet der hungrigste Magen.',
    build: cairns([[3, 0, 7], [2, 0, 2], [4, 0, 2], [-2, 0, 1], [-3, 0, 1], [-4, 0, 1]], B.BrassPanel, p => {
      for (const z of [-1, 1]) {
        p.post(3, 2, z, B.Granite)
        p.cell(3, 3, z, B.BrassPanel)
        p.post(-3, 0, z * 2, B.Granite)
        p.cell(-3, 1, z * 2, B.WoodenSeat)
      }
      p.cell(3, 5, 0, B.CompassMosaic)
    }),
  },
  {
    id: 'outpost-6', name: 'Wurzelhand', kind: 'Mal', span: 3,
    floor: B.RootLoam, accent: B.RootWicker, loot: Item.MistBerries, site: 'forest',
    story: 'Ein Sturm legte die Hand des alten Baums frei. Die Kinder steckten Beeren in die Astgabeln. Im Frühjahr trieben dort sechs kleine Sträucher aus.',
    build: cairns([[2, 0, 2], [3, -1, 3], [3, 0, 5], [3, 1, 4], [4, 0, 2]], B.MistBerryBramble, p => {
      p.cell(3, 2, 0, B.RootTotem)
      for (const z of [-2, 2]) {
        p.post(3, 0, z, B.RootLoam)
        p.cell(3, 1, z, B.MistBerryBramble)
      }
    }),
  },
  {
    id: 'outpost-7', name: 'Schieferkamm der Schneeleser', kind: 'Mal', span: 5,
    floor: B.SporeLoam, accent: B.Granite, loot: Item.FrostSloes, site: 'mountain',
    story: 'Die dunklen Platten klappern schon vor dem Windstoß. Wer am Grat die erste hört, findet neben der letzten einen geschützten Sitz.',
    build: cairns([[-2, -3, 2], [-2, -1, 3], [-2, 1, 4], [-2, 3, 5], [2, 3, 1]], B.BlueSlate, p => {
      p.box(-2, 1, -3, -2, 1, 3, B.SlateAshlar)
      for (const z of [-2, 0, 2]) p.post(-2, 0, z, B.SlateAshlar)
      p.post(-3, 3, 3, B.SlateAshlar)
      p.post(-3, 0, 2, B.Granite)
      p.cell(-3, 1, 2, B.Bench)
      p.box(-3, 4, 2, -3, 4, 3, B.BlueSlate)
    }),
  },
  {
    id: 'outpost-8', name: 'Krugstraße der Wasserträger', kind: 'Mal', span: 7,
    floor: B.SpringLoam, accent: B.Terracotta, loot: Item.HarborOats,
    story: 'Wer einen vollen Krug brauchte, stellte einen leeren an die nächste Säule. So ging auf dem langen Aufstieg kein Träger mit leerer Hand zurück.',
    build: cairns([[2, -4, 1], [-2, -2, 2], [2, 0, 1], [-2, 2, 2], [2, 4, 1]], B.CeramicJug, p => {
      for (const x of [-3, -2]) {
        for (let z = -5; z <= -3; z++) p.post(x, 0, z, B.Terracotta)
        p.cell(x, 1, -4, B.Water)
        p.cell(x, 1, -3, B.OchreTile)
        p.cell(x, 1, -5, B.OchreTile)
      }
      for (const x of [-4, -1]) p.post(x, 1, -4, B.Terracotta)
      p.cell(-4, 2, -4, B.CeramicJug)
    }),
  },
]
