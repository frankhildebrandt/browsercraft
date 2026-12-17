import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'
import { woodlandPlanks } from '../../../../parts/woodland-planks'

type Walk = 'Wäscheleine' | 'Waage' | 'Flechtwand' | 'Wasserrinne' | 'Kanzel' | 'Tröge'

function walk(style: Walk, w: number) {
  return (p: IslandPrefab, { accent, span, floor }: OutpostSpec) => {
    const { beam, wood } = p.palette
    const side = p.appearance('Geländer', ['Links', 'Rechts']) === 'Links' ? -1 : 1
    p.place(woodlandPlanks, [0, 0, 0], {
      halfWidth: w, halfLength: span, center: () => 0, supported: z => z % 2 !== 0, rails: [side], weathered: true,
    })
    p.box(0, 0, -span, 0, 0, span, floor)
    const x = -side * w
    if (style === 'Wäscheleine') {
      for (const z of [-2, 2]) p.post(x, 4, z, beam)
      p.box(x, 4, -1, x, 4, 1, B.RidgeRope)
      for (const z of [-1, 1]) p.cell(x, 3, z, B.CanvasLinen)
    }
    if (style === 'Waage' || style === 'Kanzel') {
      const l = style === 'Waage' ? 3 : 1
      p.box(x, 0, -l, -4 * side, 0, l, style === 'Waage' ? wood : accent)
      for (const z of [-l, l]) p.post(-4 * side, 1, z, accent)
      p.box(-4 * side, 1, 1 - l, -4 * side, 1, l - 1, B.RidgeHandrail)
      p.cell(-3 * side, 1, 0, style === 'Waage' ? B.MarketScale : B.ChartPlinth)
      if (style === 'Waage') p.box(-3 * side, 1, 1, -3 * side, 2, 2, B.HayBale)
    }
    if (style === 'Flechtwand') {
      p.box(x, 1, -3, x, 2, 3, accent)
      for (const z of [-3, 0, 3]) {
        p.post(x, 2, z, beam)
        p.cell(x, 3, z, B.WillowLeaves)
      }
    }
    if (style === 'Wasserrinne') {
      p.box(x, 1, -4, x, 1, 4, accent)
      p.box(x - 2 * side, 0, -4, x - side, 1, 4, accent)
      p.box(x - side, 1, -3, x - side, 1, 3, B.Water)
      for (const z of [-4, 0, 4]) p.post(x - 2 * side, 0, z, accent)
    }
    if (style === 'Tröge') for (const z of [-2, 0, 2]) {
      p.cell(x, 1, z, B.StonePlanter)
      p.cell(x, 2, z, accent)
    }
  }
}

export const walks: readonly OutpostSpec[] = [
  {
    id: 'outpost-33', name: 'Bohlensteg der Wäscherinnen', kind: 'Steg', span: 3,
    floor: B.Boards, accent: B.Log, loot: Item.Windgrain,
    story: 'In die Pfosten sind Seilrillen geschnitten. Auf den Leinen trockneten früher die Hemden der Wanderer, während diese im Gras schliefen.',
    build: walk('Wäscheleine', 1),
  },
  {
    id: 'outpost-34', name: 'Fuderbrücke', kind: 'Steg', span: 7,
    floor: B.Boards, accent: B.Log, loot: Item.HarborOats,
    story: 'Die schwersten Wagen blieben in der Mitte stehen. Dort wog der Müller die Säcke und behielt die erste Handvoll aus jedem Fuder.',
    build: walk('Waage', 2),
  },
  {
    id: 'outpost-35', name: 'Weidenflechtsteg', kind: 'Steg', span: 5,
    floor: B.MossCobble, accent: B.RootWicker, loot: Item.Dewcaps, site: 'forest',
    story: 'Die Brückenflechter bogen die frischen Ruten am Geländer. Im Jahr des großen Regens schlugen einige davon wieder Wurzeln.',
    build: walk('Flechtwand', 1),
  },
  {
    id: 'outpost-36', name: 'Aquädukt der Ziegler', kind: 'Steg', span: 5,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.GreyBarley,
    story: 'Die Lehrlinge schöpften das Wasser für den Ton direkt aus der schmalen Rinne. Die Spur eines Daumens ist an jeder Ecke zu sehen.',
    build: walk('Wasserrinne', 2),
  },
  {
    id: 'outpost-37', name: 'Kanzel über der Scharte', kind: 'Steg', span: 7,
    floor: B.Granite, accent: B.Limestone, loot: Item.CliffCapers, site: 'mountain',
    story: 'An der breitesten Stelle des Stegs legte der Bergführer sein Kartenbrett ab. Die alten Höhenlinien sind noch unter dem Glas zu sehen.',
    build: walk('Kanzel', 1),
  },
  {
    id: 'outpost-38', name: 'Farnsteg der Waldkinder', kind: 'Steg', span: 3,
    floor: B.RootLoam, accent: B.BogFern, loot: Item.Duskberries, site: 'forest',
    story: 'Zwischen den Farnen sammelten die Kinder jeden Morgen die ersten Tropfen Tau. Für eine Tasse brauchten sie den ganzen Steg.',
    build: walk('Tröge', 2),
  },
]
