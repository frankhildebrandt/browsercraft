import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'
import { houseRoof } from '../../../../parts/toolkit'

type Yard = 'Backofen' | 'Dreschplatz' | 'Holzlager' | 'Waschhof' | 'Töpferei' | 'Sennerei'

function yard(style: Yard, w: number, l: number) {
  return (p: IslandPrefab, { accent, floor }: OutpostSpec) => {
    const { beam, stone } = p.palette
    const wall = style === 'Waschhof' ? B.MossCobble : accent
    const h = p.appearance('Mauerhöhe', [1, 2])
    p.foundation(w, l, stone, -1)
    p.box(-w, 0, -l, w, 0, l, floor)
    for (const side of [-1, 1]) {
      p.box(side * w, 1, -l, side * w, h, l, wall)
      if (style === 'Sennerei') {
        p.box(side * w, h + 1, -l, side * w, h + 1, l, B.LarchHalf)
        p.lantern(side * 2, h + 1, l)
      }
      for (const z of [-l, l]) {
        p.box(side * 2, 1, z, side * w, h, z, wall)
        p.cell(side * w, h + 1, z, p.palette.trim)
      }
    }
    if (style === 'Backofen') {
      p.box(2, 1, -1, 4, 3, 1, wall)
      p.cell(2, 1, 0, B.Furnace)
      p.box(3, 4, 0, 3, 6, 0, wall)
      p.cell(-2, 1, 1, B.DiningTable)
      p.cell(-2, 2, 1, B.WindgrainLoaf)
    }
    if (style === 'Dreschplatz' || style === 'Sennerei') {
      for (const x of [-w, -2]) for (const z of [-3, 3]) p.box(x, 1, z, x, 4, z, beam)
      p.box(-w, 4, -3, -2, 4, 3, p.palette.wood)
      p.place(houseRoof, [-3, 5, 0], { halfWidth: 2, halfLength: 3, covering: style === 'Sennerei' ? 'slate' : 'thatch', form: 'gable' })
      if (style === 'Dreschplatz') {
        p.box(-4, 1, -2, -3, 2, 1, B.HayBale)
        p.cell(3, 1, 0, B.Millstone)
      } else {
        p.box(-4, 1, -2, -4, 1, 2, B.WoodPaneling)
        for (const z of [-2, 0, 2]) p.cell(-4, 2, z, B.CeramicJug)
        p.bed(-3, 1, -1, 0)
        p.cell(-3, 3, 2, B.HangingLantern)
        p.box(3, 1, -2, 3, 1, 2, B.WoodPaneling)
        p.cell(3, 2, 1, B.MarketScale)
        p.cell(3, 2, -1, B.CeramicJug)
        p.box(4, 1, -3, 4, 2, -2, B.HayBale)
        p.box(4, 1, 2, 4, 1, 3, B.SplitFirewood)
      }
    }
    if (style === 'Holzlager') {
      p.box(2, 1, -3, 2, 3, 0, B.SplitFirewood)
      p.cell(-2, 1, 1, B.Bench)
      p.box(-3, 3, -3, -3, 3, 3, beam)
      for (const z of [-3, 3]) p.box(-3, 1, z, -3, 3, z, beam)
    }
    if (style === 'Waschhof') {
      for (const x of [-3, 3]) for (let z = -4; z <= 4; z++) p.cell(x, 1, z, accent)
      p.box(1, 1, -2, 3, 1, 2, B.Limestone)
      p.box(2, 1, -1, 2, 1, 1, B.Water)
    }
    if (style === 'Töpferei') {
      for (const z of [-1, 0, 1]) p.cell(-w, h + 1, z, B.CeramicJug)
      p.cell(2, 1, -1, B.Furnace)
      p.cell(2, 1, 1, B.ClayPlanter)
    }
  }
}

export const yards: readonly OutpostSpec[] = [
  {
    id: 'outpost-45', name: 'Backhof der Nachteulen', kind: 'Hof', span: 5,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.GreyBarley,
    story: 'Die ersten Brote für die Straße kamen lange vor Sonnenaufgang aus dem Ofen. Eine Eule kündigte den Bäckern an, wann der Wagen um die Ecke bog.',
    build: yard('Backofen', 4, 3),
  },
  {
    id: 'outpost-46', name: 'Dreschplatz der vier Höfe', kind: 'Hof', span: 7,
    floor: B.MossCobble, accent: B.Granite, loot: Item.Windgrain,
    story: 'Vier Bauern legten ihre Mauern zusammen und sparten so genug Stein für einen Dreschplatz. Jeder brachte zur Ernte einen Balken für das Dach mit.',
    build: yard('Dreschplatz', 5, 5),
  },
  {
    id: 'outpost-47', name: 'Hof der Harzbinder', kind: 'Hof', span: 5,
    floor: B.Boards, accent: B.Log, loot: Item.ThornPear, site: 'forest',
    story: 'In den Nischen lagern noch Bretter mit bernsteinfarbenen Flecken. Die Harzbinder wickelten sie in Rinde, damit sie auf dem Heimweg nicht zusammenklebten.',
    build: yard('Holzlager', 3, 4),
  },
  {
    id: 'outpost-48', name: 'Farnhof der Heilerin', kind: 'Hof', span: 7,
    floor: B.SpringLoam, accent: B.BogFern, loot: Item.Duskberries,
    story: 'Im stillen Winkel des Hofs wusch die Heilerin die jungen Triebe. Ihren Nachfolgern hinterließ sie eine einzige Regel. Die mittlere Reihe bleibt für die Schmetterlinge.',
    build: yard('Waschhof', 4, 5),
  },
  {
    id: 'outpost-49', name: 'Töpferwinkel', kind: 'Hof', span: 3,
    floor: B.SpringLoam, accent: B.Terracotta, loot: Item.HarborOats,
    story: 'Die Töpferin stellte jeden Morgen einen schiefen Krug auf die Mauer. Vorbeikommende Lehrlinge durften ihn mitnehmen und den Fehler suchen.',
    build: yard('Töpferei', 3, 2),
  },
  {
    id: 'outpost-50', name: 'Sennhof am Steinband', kind: 'Hof', span: 7,
    floor: B.Granite, accent: B.Limestone, loot: Item.CliffCapers, site: 'mountain',
    story: 'Wenn der erste Schnee auf dem Steinband lag, gaben die Senner den letzten Käse an Wanderer ab. Die leeren Bretter trugen sie als Schlitten ins Tal.',
    build: yard('Sennerei', 5, 4),
  },
]
