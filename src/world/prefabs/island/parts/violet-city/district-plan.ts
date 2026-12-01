import type { IslandPrefab } from '../../island-prefab'
import { buildingKinds, type BuildingKind } from './district-buildings'

export function plazaAt(half: number) {
  if (half === 64) return { x: -30, z: 12, span: 6 }
  const span = Math.max(11, Math.floor(half / 12))
  return { x: -Math.floor(half * .38), z: Math.floor(half * .29), span }
}

export function hallAt(half: number) {
  if (half === 64) return { x: -18, z: -35, width: 20, depth: 14, height: 15 }
  return { x: Math.floor(half * .22), z: -Math.floor(half * .48), width: half === 128 ? 26 : 34,
    depth: half === 128 ? 18 : 24, height: half === 128 ? 15 : 18 }
}

export function wardAt(half: number, sign: number) {
  if (half === 64) return sign > 0 ? { x: 35, z: -13 } : { x: -32, z: -14 }
  return sign > 0 ? { x: Math.floor(half * .66), z: -14 } : { x: -Math.floor(half * .58), z: -25 }
}

interface Lot { x: number; z: number; size: number; kind: BuildingKind; variant: number; turn: 0 | 1 | 2 | 3 }
interface Bounds { x: number; z: number; width: number; depth: number }

/** Leave alleys and roof clearance around civic buildings and previously accepted plots. */
export function districtLots(p: IslandPrefab, half: number, depth: number, keep: number) {
  const lots: Lot[] = []
  function add(x: number, z: number, size: number, i: number) {
    const cx = x + size / 2, cz = z + size / 2
    const turn = Math.abs(cx) > Math.abs(cz) ? (cx > 0 ? 3 : 1) : (cz > 0 ? 0 : 2)
    const kind = buildingKinds[Math.floor(p.roll(8961, x, z) * buildingKinds.length)]
    lots.push({ x, z, size, kind, turn, variant: Math.floor(p.roll(8962, i) * 3) })
  }
  if (half === 64) {
    add(7 + Math.floor(p.roll(8963) * 3), -Math.floor(depth * .64), 14, 0)
    return lots
  }
  const plaza = plazaAt(half)
  const reserved: Bounds[] = [hallAt(half),
    { x: plaza.x - plaza.span, z: plaza.z - plaza.span, width: 2 * plaza.span, depth: 2 * plaza.span },
    { x: -keep - 5, z: -keep - 5, width: 2 * keep + 10, depth: 2 * keep + 10 },
    { x: -20, z: keep, width: 40, depth: depth - keep }]
  for (const sign of [-1, 1]) {
    const { x, z } = wardAt(half, sign)
    reserved.push({ x: x - 12, z: z - 12, width: 24, depth: 26 })
  }
  const rx = half - 20, rz = depth - 20
  for (let i = 0; i < Math.ceil(rx * rz / 40); i++) {
    const size = 14 + Math.floor(12 * p.roll(8970, i))
    const x = Math.floor((2 * p.roll(8971, i) - 1) * rx)
    const z = Math.floor((2 * p.roll(8972, i) - 1) * rz)
    const farX = Math.max(Math.abs(x), Math.abs(x + size)), farZ = Math.max(Math.abs(z), Math.abs(z + size))
    if ((farX / rx) ** 2 + (farZ / rz) ** 2 > 1) continue
    if ((x < 5 && x + size > -5) || (z < 5 && z + size > -5)) continue
    if (reserved.some(b => x <= b.x + b.width + 3 && x + size >= b.x - 3 &&
      z <= b.z + b.depth + 3 && z + size >= b.z - 3)) continue
    add(x, z, size, i)
    reserved.push({ x, z, width: size, depth: size })
  }
  return lots
}
