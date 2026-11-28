import { Block } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import { WATERLINE } from '../../../../ocean'
import type { PrefabBuilder } from '../../prefab-builder'
import type { IslandPrefab } from '../../island-prefab'

export function leyGateLayout(p: IslandPrefab) {
  const half = Number(p.configuration.get('Grösse')) / 2
  const depth = Number(p.configuration.get('Nord-Süd-Spanne')) / 2
  let x = 0, z = 0, best = Infinity
  for (let i = 0; i < 30; i++) {
    const dx = Math.round((p.roll(9001, i) - .5) * half * 1.3)
    const dz = Math.round((p.roll(9002, i) - .5) * depth * 1.3)
    const y = p.ground(dx, dz)
    if (y + p.y <= WATERLINE + 2 || Math.hypot(dx, dz) < 24) continue
    const relief = Math.max(...[-5, 5].flatMap(a => [-5, 5].map(b => Math.abs(p.ground(dx + a, dz + b) - y))))
    if (relief >= best) continue
    x = dx
    z = dz
    best = relief
    if (best === 0) break
  }
  const y = p.ground(x, z)
  const turn = Math.floor(p.roll(9003) * 3), direction = p.roll(9004) < .5 ? 1 : -1
  const positions = [[-3, 1], [0, -2], [3, 1]]
  const runes = positions.map((_, i): Vec3 => {
    const [dx, dz] = positions[(turn + i * direction + 3) % 3]
    return p.world(x + dx, y + 2, z + dz)
  })
  return { shrine: p.world(x, y + 1, z + 4), landing: p.world(0, 1, depth - 23), runes }
}

export function leyShrine(p: IslandPrefab) {
  const { shrine, landing, runes } = leyGateLayout(p)
  // The violet city is anchored facing south. Frame the ground in the same coordinates as its linked stones.
  const x = shrine[0] - p.x, y = shrine[1] - p.y - 1, z = shrine[2] - p.z - 4
  p.box(x - 5, y - 2, z - 5, x + 5, y, z + 6, Block.MossedAshlar)
  p.box(x - 5, y + 1, z - 5, x + 5, y + 8, z + 6, Block.Air)
  for (const s of [-1, 1]) {
    p.box(x + s * 5, y + 1, z - 4, x + s * 5, y + 4, z - 3, Block.VioletTuff)
    p.cell(x + s * 5, y + 5, z - 3, Block.LeyLight)
  }
  for (const [i, [wx, wy, wz]] of runes.entries()) {
    const dx = wx - p.x, dy = wy - p.y, dz = wz - p.z
    p.cell(dx, dy - 1, dz, Block.Marble)
    p.cell(dx, dy, dz, Block.LeyRune)
    p.box(dx - 1, dy - 1, dz - 1, dx + 1, dy + 2 * i, dz - 1, Block.VioletTuff)
    for (let k = 0; k <= i; k++) {
      p.box(dx - 1, dy + 2 * k, dz - 1, dx + 1, dy + 2 * k, dz - 1, Block.DockBrass)
      p.cell(dx, dy + 2 * k, dz - 1, Block.Glow)
    }
  }
  const terrace = landing[2] - p.z
  p.box(-4, 0, terrace - 3, 4, 0, terrace + 3, Block.BasinMosaic)
  for (const [cx, cy, cz] of [[x, y, z + 4], [0, 0, terrace]]) {
    p.place(leyArch, [cx, cy + 1, cz], undefined)
    p.cell(cx, cy + 1, cz, Block.LeyGate)
  }
}

/** Build the standalone portal frame. The city shrine supplies the linked gate stone. */
export function leyArch(p: PrefabBuilder) {
  for (const side of [-1, 1]) {
    p.box(side * 3, 0, 0, side * 3, 2, 0, Block.Marble)
    p.cell(side * 2, 3, 0, Block.DockBrass)
    p.cell(side * 3, 2, 1, Block.QuartzLantern)
  }
  p.box(-1, 4, 0, 1, 4, 0, Block.MoonIvory)
  p.cell(0, 5, 0, Block.LeyLight)
}
