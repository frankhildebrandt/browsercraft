import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = ['Schmal', 'Breit'] as const
const depths = ['Kurz', 'Mittel', 'Lang'] as const
const veins = ['Wenig', 'Band', 'Wand'] as const
const props = ['Keine', 'Holz', 'Stein'] as const

/** Half-width of the open quartz cut. */
export function cutHalf(name: typeof widths[number]) { return name === 'Breit' ? 3 : 2 }

/** How far the cut runs into the slope. */
export function cutLength(name: typeof depths[number]) {
  if (name === 'Lang') return 5
  if (name === 'Mittel') return 4
  return 3
}

export function propBlock(name: typeof props[number], stone: number, beam: number) {
  if (name === 'Holz') return beam
  if (name === 'Stein') return stone
  return Block.Air
}

export default definePrefab({
  lore: { stories: [
    'Im Quarz fing ein Sonnenstrahl das Auge der Schürferin. Sie folgte dem Licht statt der Ader und fand einen zweiten Ausgang. Der wurde später ihr wertvollster Fund.',
  ] },
  id: 'mine-2', name: 'Quarzschürfe', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Tiefe', depths)
  const vein = p.appearance('Ader', veins)
  const prop = p.appearance('Stütze', props)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const w = cutHalf(span)
  const l = cutLength(depth)
  const { stone, beam } = p.palette
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 3, l, stone)
  p.box(-w, 1, -l, w, 3, -l, stone)
  p.box(-w, 1, l, -2, 2, l, stone)
  p.box(2, 1, l, w, 2, l, stone)
  p.box(-(w - 1), 1, 1 - l, w - 1, 4, l - 1, Block.Air)
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  for (let x = 1 - w; x <= w - 1; x++) {
    if (vein !== 'Wenig' || x === 0) p.cell(x, 2, -l, Block.Quartz)
    if (vein === 'Wand') p.cell(x, 1, -l, Block.Quartz)
  }
  const stay = propBlock(prop, stone, beam)
  if (stay !== Block.Air) p.box(1 - w, 1, 0, 1 - w, 3, 0, stay)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  if (vein !== 'Wenig') p.cell(w + 1, 1, l, Block.Quartz)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, l + 1, 1, 0, l + 1, stone)
  p.box(-1, 1, l + 1, 1, 3, l + 1, Block.Air)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, l + 2)
  p.treasure(1, 1, -1, [
    { id: Item.Crystal, count: vein === 'Wand' ? 3 : vein === 'Band' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', span === 'Breit' ? 7 : 5)
  p.describe('Hoflänge', l * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -1)
})
