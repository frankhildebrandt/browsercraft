import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'

const corners = [{ x: 1, z: 1 }, { x: -1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: -1 }] as const
const uses = ['Lager', 'Rast', 'Wache', 'Brunnennische'] as const

export default definePrefab({
  lore: { stories: [
    'Als die Tore abends schlossen, schob der Wächter seinen Schlüssel unter dem vierten hindurch. Eine Hebamme kam hinein. Am Morgen wartete der Schlüssel in einem frisch gewaschenen Windeltuch.',
  ] },
  id: 'court-8', name: 'Hof der vier Tore', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 7, length: 7, height: 8, groundProbeReach: 10, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const { width: w, length: l } = p
  const rooms = p.appearance('Eckräume', [2, 3, 4])
  const seal = p.appearance('Verschluss', ['Keiner', 'Hintertor', 'Osttor'])
  const age = p.appearance('Baualter', ['Junger Ziegel', 'Alter Bruchstein'])
  const condition = p.appearance('Erhaltung', ['Intakt', 'Verwittert', 'Eingestürzte Ecke'])
  const stone = age === 'Junger Ziegel' ? Block.FlemishBrick : p.palette.stone
  p.foundation(w, l, stone)
  p.box(-w + 1, 1, -l + 1, w - 1, 5, l - 1, Block.Air)
  for (let x = -w; x <= w; x++) for (let z = -l; z <= l; z++) {
    if ((x + z) % 2 === 0) p.cell(x, 0, z, Block.GardenPaving)
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  p.box(-w, 1, -l, w, 4, -l, stone)
  p.box(-w, 1, l, w, 4, l, stone)
  p.box(-w, 1, -l + 1, -w, 4, l - 1, stone)
  p.box(w, 1, -l + 1, w, 4, l - 1, stone)
  for (const z of [-l, l]) p.place(arch, [0, 0, z], { halfWidth: 2, height: 4, material: stone })
  for (const x of [-w, w]) p.place(arch, [x, 0, 0], { halfWidth: 2, height: 3, material: stone }, 1)
  for (const [index, corner] of corners.slice(0, rooms).entries()) {
    const x = corner.x * (w - 2)
    const z = corner.z * (l - 2)
    p.box(corner.x * 2, 4, corner.z * 2, x, 4, z, p.palette.trim)
    if (condition !== 'Intakt' && p.roll(30, corner.x, corner.z) < .4) p.cell(x, 2, z, Block.MossCobble)
    furnish(p, uses[index], corner.x * 2, corner.z * 2)
  }
  if (condition === 'Eingestürzte Ecke') {
    const fall = corners[rooms - 1]
    p.box(fall.x * (w - 1), 2, fall.z * (l - 1), fall.x * w, 4, fall.z * l, Block.Air)
    p.cell(fall.x * (w - 1), 1, fall.z * (l - 1), Block.MossCobble)
  }
  p.box(-1, 1, -l, 1, 3, l, Block.Air)
  p.box(-w, 1, -1, w, 3, 1, Block.Air)
  if (seal === 'Hintertor') p.box(-1, 1, -l, 1, 3, -l, stone)
  if (seal === 'Osttor') p.box(w, 1, -1, w, 3, 1, stone)
  p.cell(2, 2, l - 1, Block.CopperLantern)
  p.cell(-2, 2, l - 1, Block.CopperLantern)
  p.describe('Räume', 1 + rooms)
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

function furnish(p: { cell: (x: number, y: number, z: number, block: number) => void; treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void; roll: (tag: number, x?: number, z?: number) => number }, use: typeof uses[number], x: number, z: number) {
  if (use === 'Lager') {
    p.treasure(x, 1, z, [
      { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(40, x, z) * 3) },
      { id: Block.Brick, count: 4 + Math.floor(p.roll(41, x, z) * 4) },
    ])
    p.cell(x, 1, z + Math.sign(z), Block.FreightCrate)
    return
  }
  if (use === 'Rast') {
    p.cell(x, 1, z, Block.WoodenSeat)
    p.cell(x, 1, z + Math.sign(z), Block.CeramicJug)
    return
  }
  if (use === 'Wache') {
    p.cell(x, 1, z, Block.CopperLantern)
    p.cell(x, 2, z, Block.MourningBell)
    return
  }
  p.cell(x, 1, z, Block.CeramicJug)
  p.cell(x, 0, z, Block.CompassMosaic)
}
