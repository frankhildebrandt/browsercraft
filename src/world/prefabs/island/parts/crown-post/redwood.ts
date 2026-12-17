import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Layer rounded sprays of needles at the tips of the rising boughs. */
function spray(p: PrefabBuilder, x: number, y: number, z: number, radius: number) {
  for (let dz = -radius; dz <= radius; dz++) {
    const span = Math.floor(Math.sqrt(radius * radius - dz * dz))
    p.box(x - span, y, z + dz, x + span, y + 1, z + dz, B.RedwoodLeaves)
    if (span > 1) p.box(x - span + 1, y + 2, z + dz, x + span - 1, y + 2, z + dz, B.RedwoodLeaves)
  }
}

/** Carry the post on a fluted redwood with buttress roots, an uneven crown and a living leader. */
export function postTree(p: PrefabBuilder, height: number, spread: number) {
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) {
    const radius = Math.hypot(x, z)
    if (radius > 4.5) continue
    const top = Math.min(height - 2, Math.floor(height * (1.42 - radius / 4.8)))
    p.post(x, top, z, B.RedwoodLog)
  }
  for (const [dx, dz] of [[-1, 0], [-1, -1], [1, -1], [0, -1], [-1, 1], [1, 0]]) {
    for (let i = 3; i <= 8; i++) {
      const x = dx * i, z = dz * i
      p.post(x, 8 - i, z, B.RedwoodLog)
      if (i < 6) p.post(x + dz, 6 - i, z - dx, B.RedwoodLog)
    }
  }
  for (const side of [-1, 1]) {
    for (let z = 2; z <= 12; z++) {
      const x = side * Math.floor((z + 1) / 3), y = 4 + Math.floor(z * .6)
      p.box(x - 1, y - 1, z, x + 1, y + 1, z, B.RedwoodLog)
    }
  }
  for (let n = 0; n < 11; n++) {
    const angle = n * 2.40 + .36
    const length = Math.max(3, spread - Math.floor(n * .65))
    const y = height - 14 + n
    let previousZ = 0
    for (let i = 1; i <= length; i++) {
      const x = Math.round(Math.cos(angle) * i), z = Math.round(Math.sin(angle) * i)
      const rise = Math.round(i * .49)
      p.box(x, y + rise - 1, previousZ, x + Number(i < 4), y + rise, z, B.RedwoodLog)
      previousZ = z
      if (i === length || i === length - 3) {
        spray(p, x, Math.min(height - 3, y + rise + 1), z, i === length ? 3 : 2)
      }
    }
  }
  spray(p, 0, height - 3, 0, 3)
  spray(p, 0, height - 1, 0, 1)
}
