import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'
import { houseRoof } from '../../../../parts/toolkit'

type Tower = 'Bruchkante' | 'Ziegelband' | 'Nester' | 'Hochsitz' | 'Messstand' | 'Leuchtkorb'

/** Keep the middle of the near parapet open for the ladder and its landing. */
function lookout(style: Tower, x: number, height: number) {
  return (p: IslandPrefab, { accent }: OutpostSpec) => {
    const { stone, beam, wood } = p.palette
    const h = height + p.appearance('Aufstockung', [0, 1])
    const material = style === 'Leuchtkorb' ? B.LimestoneAshlar : accent
    for (let i = x - 1; i <= x + 1; i++) for (let z = -1; z <= 1; z++) {
      if (style !== 'Hochsitz' || i !== x && z !== 0 || i === x && z === 1) p.post(i, h, z, material)
    }
    const edge = style === 'Bruchkante' ? 1 : 2
    p.box(x - edge, h, -edge, x + edge, h, edge - 1, style === 'Hochsitz' ? wood : stone)
    for (const i of [x - edge, x + edge]) p.box(i, h + 1, -edge, i, h + 1, edge - 1, B.RidgeHandrail)
    p.box(x - edge, h + 1, -edge, x + edge, h + 1, -edge, B.RidgeHandrail)
    p.post(x, 0, 2, stone)
    p.box(x, 1, 2, x, h, 2, B.OakLadder + (p.rotation + 2) % 4)
    for (let i = 1; i <= 2; i++) p.post(x - i * Math.sign(x), 0, 2, stone)
    if (style === 'Ziegelband') {
      p.box(x - 1, h - 2, -1, x + 1, h - 2, 1, B.Limestone)
      for (const i of [x - 2, x + 2]) p.box(i, h + 1, -2, i, h + 2, -2, B.FlemishBrick)
    }
    if (style === 'Nester') {
      p.box(x - 1, h + 1, -1, x + 1, h + 2, -1, B.WickerBlock)
      p.box(x - 2, h + 3, -2, x + 2, h + 3, 0, B.Leaves)
      p.cell(x, h + 2, -1, B.Air)
    }
    if (style === 'Hochsitz') {
      for (const i of [x - 1, x + 1]) for (const z of [-2, 1]) p.box(i, h + 1, z, i, h + 3, z, beam)
      p.place(houseRoof, [x, h + 4, 0], { halfWidth: 1, halfLength: 2, covering: 'cedar', form: 'gable' })
      p.cell(x - 1, h + 1, 0, B.WoodenSeat)
      p.cell(x + 1, h + 2, -1, B.HangingLantern)
      p.cell(x + 1, h + 3, -1, B.HempBridgeHanger)
      for (const side of [-1, 1]) {
        p.box(x + side, h - 1, -2, x + side, h - 1, 1, wood)
        p.cell(x + side, 2, 2, B.ShelfFungus)
      }
    }
    if (style === 'Messstand') {
      p.box(x - 1, h + 1, -1, x - 1, h + 4, -1, beam)
      p.box(x, h + 4, -1, x + 1, h + 4, -1, B.WindCloth)
      p.cell(x + 1, h + 1, -1, B.ChartPlinth)
    }
    if (style === 'Leuchtkorb') {
      p.box(x, h + 1, -1, x, h + 2, -1, B.BrassPanel)
      p.cell(x, h + 3, -1, B.SeaBeacon)
      p.box(x - 1, h + 4, -1, x + 1, h + 4, -1, B.OxidizedCopper)
      p.cell(x, h + 5, -1, accent)
    }
  }
}

export const towers: readonly OutpostSpec[] = [
  {
    id: 'outpost-27', name: 'Der halbe Ausguck', kind: 'Turm', span: 3,
    floor: B.Granite, accent: B.Granite, loot: Item.StormRivet,
    story: 'Ein Steinschlag nahm dem alten Wachturm sein oberes Stockwerk. Die Kinder bauten eine Leiter an das, was blieb. Für ihren Blick über den Zaun reicht die Höhe noch.',
    build: lookout('Bruchkante', 3, 3),
  },
  {
    id: 'outpost-28', name: 'Ziegelwarte der Köhler', kind: 'Turm', span: 5,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.CinderPods,
    story: 'In das rote Mauerwerk setzte die Nachtwache ein helles Band. Vom Wald aus zählten die Köhler ihre letzten Schritte bis zu diesem Streifen.',
    build: lookout('Ziegelband', -3, 5),
  },
  {
    id: 'outpost-29', name: 'Der grüne Taubenschlag', kind: 'Turm', span: 3,
    floor: B.MossCobble, accent: B.MossCobble, loot: Item.SnowLichen,
    story: 'Nach dem Auszug der Wächter besetzten Tauben die Mauerlöcher. Die letzte Heimkehrerin trägt immer noch einen schmalen Ring aus Messing.',
    build: lookout('Nester', -3, 4),
  },
  {
    id: 'outpost-30', name: 'Baumwacht am Harzpfad', kind: 'Turm', span: 5,
    floor: B.Boards, accent: B.Log, loot: Item.CloudHaws, site: 'forest',
    story: 'Der Harzsammler schlug vom Hochsitz drei Mal gegen das Holz, wenn der Wagen kam. Die Eichelhäher lernten das Zeichen vor den Lehrlingen.',
    build: lookout('Hochsitz', 3, 6),
  },
  {
    id: 'outpost-31', name: 'Gratwarte der Wolkenzähler', kind: 'Turm', span: 7,
    floor: B.Granite, accent: B.Limestone, loot: Item.FrostSloes, site: 'mountain',
    story: 'Oben notierte eine Hirtin, welche Wolken den Pass erreichten. Ihr Bruder verglich die Zeichen im Tal mit der Zahl der vollen Regentonnen.',
    build: lookout('Messstand', -3, 7),
  },
  {
    id: 'outpost-32', name: 'Irrlicht über dem Salzsee', kind: 'Turm', span: 3,
    floor: B.Limestone, accent: B.GlowMoss, loot: Item.Brinefruit,
    story: 'Die Leuchte war für die Boote auf einem See gedacht, den es längst nicht mehr gibt. Im Winter folgen die Schlittenfahrer ihrem grünen Licht.',
    build: lookout('Leuchtkorb', 3, 5),
  },
]
