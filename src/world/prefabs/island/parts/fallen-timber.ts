import { Block } from '../../../block-ids'
import { WATERLINE } from '../../../ocean'
import { ellipse } from '../ellipse'
import type { IslandPrefab } from '../island-prefab'

type RootForm = 'Breit aufgefächert' | 'Schräg gekippt' | 'Gesplittert'

/** Leave the shallow pit and the broken roots on opposite sides of the lifted soil. */
export function rootPlate(p: IslandPrefab, z: number, form: RootForm, tall: number) {
  ellipse(2, 2, (x, dz, edge) => {
    const pit = z - 2 + dz
    const ground = p.ground(x, pit)
    const depth = Math.min(edge < .55 ? 2 : 1, ground + p.y - WATERLINE - 1)
    if (depth < 1) return
    p.cell(x, ground - depth, pit, Block.RootLoam)
    p.box(x, ground - depth + 1, pit, x, ground, pit, Block.Air)
  })

  const span = form === 'Breit aufgefächert' ? 3 : 2
  const lean = form === 'Schräg gekippt' ? (p.roll(31) < .5 ? -1 : 1) : 0
  const roots = Block.Deadwood + (p.rotation + 1) % 2
  for (let x = -span; x <= span; x++) {
    const chipped = x !== 0 && p.roll(8, x) < (form === 'Gesplittert' ? .66 : .22)
    const top = Math.max(1, tall - Math.abs(x) - Number(chipped))
    const face = z + Math.round(x * lean / 2)
    p.post(x, top - 1, face, Block.RootLoam)
    p.cell(x, top, face, chipped ? Block.RootWicker : p.palette.beam)
    p.cell(x, top - 1, face + 1, roots)
    if (x !== 0 && p.roll(32, x) > .55) p.cell(x, top + 1, face, Block.MossCarpet)
    if (Math.abs(x) === span) p.post(x, top - 1, face - 1, Block.RootLoam)
  }
}

/** Lay a single tapered trunk with short broken branches and patches of regrowth. */
export function fallenTrunk(p: IslandPrefab, length: number, growth: number, branches: number) {
  const bark = Block.Deadwood + p.rotation % 2
  const fork = Block.Deadwood + (p.rotation + 1) % 2
  const trunkBase = (z: number) => Math.max(-1, Math.min(1, p.ground(0, z) + 1))
  for (let z = -length; z <= length; z++) {
    const y = trunkBase(z)
    p.post(0, y, z, bark)
    if (z < length - 1) p.cell(0, y + 1, z, bark)
    if (z < length - 3) for (const x of [-1, 1]) p.post(x, y, z, bark)
    if (z === 0 || z % 3 === 0 && p.roll(32, z) < .68 && z > 1 - length) p.cell(0, z < length - 1 ? y + 2 : y + 1, z, growth)
  }
  for (let i = 0; i < branches; i++) {
    const z = length - 2 - i * 3
    const side = p.roll(66, i) < .5 ? -1 : 1
    const y = trunkBase(z)
    p.box(side, y + 1, z, side * 2, y + 1, z, fork)
    p.box(side * 2, y, z, side * 3, y, z, fork)
  }
}

/** Leave a body-height path inside the bark with a floor matched to the woodland entrance. */
export function hollowTimber(p: IslandPrefab, length: number, width: number, open: boolean) {
  const floor = p.ground(0, length + 1)
  const bark = Block.Deadwood + p.rotation % 2
  for (let z = -length; z <= length; z++) {
    for (let x = -width; x <= width; x++) p.post(x, floor, z, bark)
    for (const side of [-1, 1]) {
      p.box(side * 2, floor + 1, z, side * 2, floor + 2, z, bark)
      if (width === 3 && (Math.abs(z) < length - 1 || p.roll(27, side, z) < .3)) p.cell(side * 3, floor + 1, z, bark)
    }
  }
  p.box(-2, floor + 3, -length, 2, floor + 3, length, bark)
  p.box(0, floor + 4, -length + 1, 0, floor + 4, length - 2, bark)
  for (const side of [-1, 1]) {
    const z = side < 0 ? 1 - length : length - 3
    p.cell(side, floor + 4, z, Block.MossCarpet)
    p.cell(side * 2, floor + 3, z + 1, Block.ShelfFungus)
  }
  p.box(-1, floor + 1, -length, 1, floor + 2, length, Block.Air)
  if (!open) p.box(-1, floor + 1, -length, 1, floor + 2, -length, bark)
  p.access(0, length + 1)
  return floor
}
