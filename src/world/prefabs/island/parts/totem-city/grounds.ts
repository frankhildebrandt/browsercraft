import { Block } from '../../../../block-ids'
import { crownLayers } from '../../../../tree-crowns'
import type { IslandPrefab } from '../../island-prefab'

/** Terrace the bluff in long strata and leave a break between the settlement and its bridgehead. */
export function grassBluff(p: IslandPrefab) {
  for (let z = -49; z <= 46; z++) {
    const shoulder = Math.max(0, Math.abs(z + 2) - 25)
    const left = -48 + Math.round(shoulder * .69 + Math.sin(z * .21) * 1.5)
    const right = 48 - Math.round(shoulder * .72 + Math.sin(z * .28))
    let bottom = -5, top = 23
    for (let x = left; x <= right; x++) {
      const ground = p.ground(x, z)
      bottom = Math.min(bottom, ground)
      top = Math.max(top, ground)
    }
    p.box(left, bottom, z, right, -5, z, Block.WindLimestone)
    p.box(left + 1, -4, z, right - 1, -3, z, Block.Terracotta)
    p.box(left + 2, -2, z, right - 2, -1, z, Block.Earth)
    p.box(left + 2, 0, z, right - 2, 0, z, Block.Meadow)
    p.box(left, 1, z, right, top, z, Block.Air)
  }
  for (let z = -7; z <= 46; z++) {
    const bend = Math.round(1.7 * Math.sin(z * .13))
    const width = z < 10 ? 4 : 2
    p.box(bend - width, 0, z, bend + width, 0, z, Block.BluffTrail)
  }
  for (let z = 37; z <= 44; z++) {
    const edge = Math.round((z - 37) * .8)
    p.box(-32 + edge, -6, z, 6 + edge, 0, z, Block.Air)
  }
  p.box(-2, 0, 36, 2, 0, 45, Block.Boards)
  for (const x of [-2, 2]) {
    p.box(x, -1, 36, x, -1, 45, Block.CedarLog)
    p.box(x, 1, 36, x, 1, 45, Block.RidgeRope)
    for (const z of [36, 45]) p.box(x, -2, z, x, 2, z, Block.CedarLog)
  }
}

/** Raise weathered, flat-topped outcrops behind the council lodge. */
export function paintedButtes(p: IslandPrefab) {
  for (const [x, z, radius, height] of [[-4, -42, 7, 17], [6, -41, 6, 15], [-15, -40, 4, 8]]) {
    for (let y = 1; y <= height; y++) {
      const r = Math.max(2, radius - Math.floor(y * .23))
      for (let dz = -r; dz <= r; dz++) {
        const w = Math.round(Math.sqrt(r * r - dz * dz))
        p.box(x - w, y, z + dz, x + w, y, z + dz, y < 5 ? Block.Ruststone : Block.VioletTuff)
      }
    }
  }
}

/** Fan the plaza paths out to the doorways on both sides. */
export function lodgePath(p: IslandPrefab, x: number, z: number) {
  for (let i = 0; i <= Math.abs(x); i++) {
    const bend = Math.round(Math.sin(i / Math.abs(x) * Math.PI) * 2)
    const at = i * Math.sign(x)
    p.box(at, 0, z + bend - 1, at, 0, z + bend + 1, Block.BluffTrail)
  }
}

export function bluffSpruce(p: IslandPrefab, x: number, z: number, height: number) {
  p.box(x, 1, z, x, height, z, Block.LarchLog)
  for (const [level, radius] of crownLayers('spruce', 0)) {
    for (let dx = -radius; dx <= radius; dx++) {
      const width = Math.floor(Math.sqrt(radius * radius - dx * dx))
      p.box(x + dx, height + level, z - width, x + dx, height + level, z + width, Block.Needles)
    }
    if (level < 0) p.cell(x, height + level, z, Block.LarchLog)
  }
}

/** A low open-sided skin shelter for the hide workers beside the bridge. */
export function hideRack(p: IslandPrefab) {
  for (const x of [-13, -7]) for (const z of [32, 35]) {
    const beam = z === 32 ? 3 : 4
    p.box(x, 1, z, x, beam, z, Block.CedarLog)
    p.cell(x, beam + 1, z, Block.RopeCoil)
  }
  p.box(-12, 3, 32, -8, 3, 33, Block.Rawhide)
  p.box(-12, 3, 34, -8, 3, 34, Block.RawhideRoof + p.rotation)
  p.box(-12, 4, 35, -8, 4, 35, Block.Rawhide)
  p.cell(-12, 1, 33, Block.FreightCrate)
  p.cell(-12, 2, 33, Block.RopeCoil)
  p.cell(-8, 1, 34, Block.CeramicJug)
}
