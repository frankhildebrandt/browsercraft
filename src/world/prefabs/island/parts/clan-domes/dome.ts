import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface Earth {
  /** The coiled clay of the shells and the ring wall. */
  readonly body: number
  /** The raised ribs drawn up the shells while the clay is still wet. */
  readonly rib: number
  /** The trodden floor of the yard and the houses. */
  readonly yard: number
}

export interface Shell {
  readonly x: number
  readonly z: number
  /** Radius at the foot and height of the inner vault. The solid tip sits one block higher. */
  readonly radius: number
  readonly height: number
  /** Doorway direction as a local unit step, or none for a closed granary. */
  readonly door?: readonly [number, number]
  /** Leave the tip open as a smoke hole. */
  readonly vent?: boolean
}

/** Radius of a pointed shell at height `y`: broad at the foot and drawn in towards a narrow tip. */
const radiusAt = ({ radius, height }: Shell, y: number) => y > height ? -1 : radius * (1 - (y / (height + 1)) ** 1.6) + .45

/**
 * A pointed clay shell one block thick, set on the yard floor. Cells inside the shell are hollowed out wherever
 * the shell closes over them on every side and above, so the tip and the steep upper courses stay solid.
 * Eight studded ribs run up the outside towards the tip, and a keyhole doorway opens towards `door`.
 */
export function shellDome(p: PrefabBuilder, earth: Earth, shell: Shell) {
  const { x: cx, z: cz, radius, height } = shell
  const inside = (dx: number, y: number, dz: number) => y >= 1 && Math.hypot(dx, dz) <= radiusAt(shell, y - 1)
  const reach = Math.ceil(radius) + 1
  for (let dx = -reach; dx <= reach; dx++) for (let dz = -reach; dz <= reach; dz++) {
    for (let y = 1; y <= height + 1; y++) {
      if (!inside(dx, y, dz)) continue
      const hollow = inside(dx + 1, y, dz) && inside(dx - 1, y, dz) && inside(dx, y, dz + 1) && inside(dx, y, dz - 1)
        && inside(dx, y + 1, dz)
      if (hollow) { p.cell(cx + dx, y, cz + dz, B.Air); continue }
      const line = dx === 0 || dz === 0 || Math.abs(dx) === Math.abs(dz)
      const rib = line && y % 2 === 0 && y < height
      p.cell(cx + dx, y, cz + dz, rib ? earth.rib : earth.body)
    }
  }
  if (shell.vent) p.cell(cx, height + 1, cz, B.Air)
  if (shell.door) keyhole(p, cx, cz, radius, shell.door)
}

/**
 * The Musgum doorway: narrow at the floor, widest at shoulder height so a load can be carried in, and drawn in
 * again under the lintel.
 */
function keyhole(p: PrefabBuilder, cx: number, cz: number, radius: number, [dx, dz]: readonly [number, number]) {
  const [sx, sz] = [dz, dx]
  for (let r = 0; r <= Math.ceil(radius) + 1; r++) {
    const x = cx + dx * r, z = cz + dz * r
    p.box(x, 1, z, x, 2, z, B.Air)
    if (radius >= 3) {
      p.cell(x + sx, 2, z + sz, B.Air)
      p.cell(x - sx, 2, z - sz, B.Air)
      p.cell(x, 3, z, B.Air)
    }
  }
}
