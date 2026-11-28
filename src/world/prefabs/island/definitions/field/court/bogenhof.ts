import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'

/** Space the arcade bays so the end gates stay clear of the piers. */
function bayLine(bays: number, length: number) {
  const inner = length - 2
  return Array.from({ length: bays }, (_, index) =>
    Math.round(-inner + index * (2 * inner) / Math.max(1, bays - 1)))
}

export default definePrefab({
  lore: { stories: [
    'Im Bogenhof wohnte eine Geigerin, die keine Bühne bezahlen konnte. Sie spielte in den kleinsten Bogen hinein. Am anderen Ende hörten die Marktleute jede Note.',
  ] },
  id: 'court-6', name: 'Bogenhof', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 8, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const { width: w, length: l } = p
  const bays = p.appearance('Joche', [2, 3, 4])
  const gates = p.appearance('Tore', ['Zwei', 'Vier'])
  const age = p.appearance('Baualter', ['Junger Ziegel', 'Alter Bruchstein'])
  const condition = p.appearance('Erhaltung', ['Intakt', 'Verwittert', 'Eingestürzter Bogen'])
  const stall = p.appearance('Seitenlaube', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const stone = age === 'Junger Ziegel' ? Block.FlemishBrick : p.palette.stone
  const worn = condition !== 'Intakt'
  p.foundation(w, l, stone)
  p.box(-w + 1, 1, -l + 1, w - 1, 5, l - 1, Block.Air)
  for (let x = -w; x <= w; x++) for (let z = -l; z <= l; z++) {
    if ((x + z) % 2 === 0) p.cell(x, 0, z, Block.GardenPaving)
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  for (const z of [-l, l]) p.place(arch, [0, 0, z], { halfWidth: w - 1, height: 4, material: stone })
  const line = bayLine(bays, l)
  for (const side of [-1, 1]) {
    for (const z of line) {
      if (gates === 'Vier' && Math.abs(z) <= 1) continue
      p.box(side * (w - 2), 1, z, side * (w - 2), 4, z, stone)
      p.cell(side * (w - 2), 5, z, p.palette.trim)
      if (worn && p.roll(12, side, z) < .45) p.cell(side * (w - 2), 2, z, Block.MossCobble)
    }
    p.box(side * w, 1, -l + 1, side * w, 3, l - 1, stone)
    p.cell(side * (w - 1), 4, l - 1, Block.CopperLantern)
  }
  if (gates === 'Vier') {
    for (const side of [-1, 1]) p.place(arch, [side * w, 0, 0], { halfWidth: 2, height: 3, material: stone }, 1)
  }
  const booth = l - 2
  p.box(stall * (w - 1), 1, booth - 1, stall * (w - 1), 3, booth, stone)
  p.box(stall * (w - 2), 4, booth - 1, stall * (w - 2), 4, booth, p.palette.trim)
  p.cell(stall * (w - 2), 1, booth, Block.WoodenSeat)
  p.cell(stall * (w - 2), 1, booth - 1, Block.CeramicJug)
  p.cell(stall * (w - 1), 2, booth, Block.CopperLantern)
  p.treasure(stall * (w - 2), 1, booth - 2, [
    { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(21) * 3) },
    { id: Block.Brick, count: 4 + Math.floor(p.roll(22) * 4) },
  ])
  if (condition === 'Eingestürzter Bogen') {
    const ruin = line[line.length - 1]
    p.box(-stall * w, 2, ruin - 1, -stall * (w - 2), 5, ruin + 1, Block.Air)
    p.cell(-stall * (w - 1), 1, ruin, Block.MossCobble)
    p.cell(-stall * (w - 1), 1, ruin + 1, stone)
  }
  p.box(-1, 1, -l, 1, 3, l, Block.Air)
  if (gates === 'Vier') p.box(-w, 1, -1, w, 3, 1, Block.Air)
  p.describe('Räume', gates === 'Vier' ? 2 : 1)
  const stairs = Block.StoneStairs + (p.rotation + 2) % 4
  let step = 0
  for (let z = l + 1; z <= l + 10; z++) {
    const low = Math.min(p.ground(0, z), p.ground(1, z))
    if (low >= step) {
      for (const x of [0, 1]) p.box(x, low + 1, z, x, low + 4, z, Block.Air)
      p.access(0, z)
      break
    }
    for (const x of [0, 1]) {
      if (p.ground(x, z) < step) p.post(x, step - 1, z, stone)
      p.cell(x, step, z, stairs)
      p.box(x, step + 1, z, x, step + 4, z, Block.Air)
    }
    step -= 1
  }
})
