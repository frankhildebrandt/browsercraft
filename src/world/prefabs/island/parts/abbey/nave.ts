import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import { abbeyLancets, abbeyRose } from './glazing'
import type { AbbeyPlan } from './plan'

const stone = Block.CryptMasonry
const plinth = Block.ArcadePier
const cornice = Block.OssuaryRelief

function arcade(p: IslandPrefab, { deck, halfNave, eaves }: AbbeyPlan, z: number) {
  for (const x of [-halfNave + 1, halfNave - 1]) {
    p.box(x, deck + 1, z, x, deck + eaves - 4, z, plinth)
    p.cell(x, deck + 1, z, cornice)
    p.cell(x - Math.sign(x), deck + 3, z, cornice)
    p.cell(x - Math.sign(x), deck + 4, z, Block.Witchglass)
  }
  for (let x = -halfNave + 1; x < halfNave; x++) {
    const height = deck + eaves - 3 + Math.floor((halfNave - Math.abs(x)) / 2)
    p.box(x, height - 1, z, x, height, z, stone)
  }
  p.cell(0, deck + eaves - 4 + Math.floor(halfNave / 2), z, cornice)
}

function supports(p: IslandPrefab, { deck, halfNave, eaves, age }: AbbeyPlan) {
  for (const side of [-1, 1]) for (const z of [-p.length + 1, -4, 4, p.length - 1]) {
    const x = side * halfNave
    p.post(x, deck, z, stone)
    p.post(x + side, deck - 2, z, plinth)
    p.box(x + side, deck - 1, z, x + side, deck + eaves - 4, z, stone)
    p.box(x + side * 2, deck - 1, z, x + side * 2, deck + 4, z, plinth)
    p.cell(x + side, deck + eaves - 3, z, cornice)
    if (age === 'Uralte Stiftung') p.cell(x + side * 2, deck + 5, z, Block.Witchglass)
  }
}

function choirAndPews(p: IslandPrefab, { deck, halfNave, age }: AbbeyPlan) {
  const screen = -p.length + 5
  for (const side of [-1, 1]) {
    p.box(side * 2, deck + 1, screen, side * (halfNave - 1), deck + 2, screen, cornice)
    p.cell(side * 2, deck + 3, screen, Block.Witchglass)
    for (const z of [1, 4, 7]) {
      p.box(side * 2, deck + 1, z, side * (halfNave - 3), deck + 1, z, Block.WoodenSeat)
    }
    p.cell(side * 4, deck + 1, -p.length + 2, age === 'Jung' ? Block.QuartzLantern : Block.Witchglass)
  }
  p.box(-2, deck + 1, -p.length + 2, 2, deck + 1, -p.length + 3, stone)
  p.cell(0, deck + 2, -p.length + 2, Block.MourningBell)
}

export function abbeyNave(p: IslandPrefab, plan: AbbeyPlan) {
  const { deck, halfNave, eaves, condition, panes } = plan
  const l = p.length
  p.box(-halfNave, deck, -l, halfNave, deck, l, stone)
  p.box(-1, deck, -l + 1, 1, deck, l + 1, Block.RunePavement)
  const wall = { height: eaves - 1, stone, plinth, cornice }
  for (const z of [-l, l]) {
    p.place(masonryWall, [0, deck + 1, z], { ...wall, halfSpan: halfNave })
    p.place(abbeyRose, [0, deck + eaves - 4, z], plan)
  }
  for (const side of [-1, 1]) {
    const x = side * halfNave
    const weathering = {
      stone: Block.MossCobble, chance: condition === 'Gepflegt' ? 0 : condition === 'Verwittert' ? .22 : .44,
      sample: (z: number, y: number) => p.roll(120 + y, x, z),
    }
    p.place(masonryWall, [x, deck + 1, 0], { ...wall, halfSpan: l - 1, weathering }, 1)
    for (const [bay, z] of [-l + 4, 0, l - 4].entries()) {
      const damaged = condition === 'Aufgebrochen' && bay === (side > 0 ? 1 : 0)
      p.place(abbeyLancets, [x, deck + eaves - 4, z], { panes, damaged, height: 4 }, 1)
    }
  }
  p.place(slateGable, [0, deck, 0], { width: halfNave, length: l, eaves, wall: stone,
    breach: condition === 'Aufgebrochen', tile: plan.age === 'Jung' ? Block.CopperRoof : Block.SlateRoof })
  p.box(-1, deck + 1, l, 1, deck + 3, l, Block.Air)
  p.cell(0, deck + 4, l, cornice)
  supports(p, plan)
  for (const z of [-l + 5, 0, l - 5]) arcade(p, plan, z)
  choirAndPews(p, plan)
}
