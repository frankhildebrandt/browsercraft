import { Block } from '../../block-ids'
import type { IslandPrefab } from '../island/island-prefab'
import type { CitadelRidge } from './ridge'
import { arch, blade } from './spires'

/** Covered processional aisles flank the grand stair. Open bays reveal the snowy courts beyond. */
export function galleries(p: IslandPrefab, ridge: CitadelRidge) {
  const start = ridge.front - 28, end = -Math.floor(ridge.length * .05)
  const spacing = p.appearance('Jochabstand', [14, 17, 20])
  for (const side of [-1, 1]) {
    const x = side * Math.floor(ridge.width * .20)
    for (let z = end; z <= start; z++) {
      const y = ridge.grade(z)
      const stair = y > ridge.grade(z + 1)
      p.box(x - 5, y, z, x + 5, y, z, stair ? Block.SlateAshlarStairs + (p.rotation + 2) % 4 : Block.BlueSlate)
      for (let dx = -6; dx <= 6; dx++) {
        const roof = y + 14 - Math.abs(dx)
        p.cell(x + dx, roof, z, Math.abs(dx) === 6 ? Block.BlueSlate : Block.BlackfrostIron)
      }
    }
    for (let z = end; z <= start; z += spacing) {
      const y = ridge.grade(z)
      arch(p, x, y, z, 5, 7)
      // A spine over each bay breaks the long snowy roofline into a repeated pointed rhythm.
      blade(p, x + side * 5, y + 8, z, 16, 2, side * 2)
    }
    arch(p, x, ridge.grade(start), start, 5, 7)
  }
}

/** Unequal sprays of ice and buttressed beacon plinths mark the breaks between the three stair flights. */
export function stairBeacons(p: IslandPrefab, ridge: CitadelRidge) {
  for (const side of [-1, 1]) for (const fraction of [.48, .69, .95]) {
    const z = ridge.back + Math.floor(ridge.length * fraction)
    const x = side * Math.floor(ridge.width * .120)
    const h = 11 + Math.floor(p.roll(5114, x, z) * 12), y = ridge.grade(z)
    p.box(x - 4, y, z - 4, x + 4, y + 1, z + 4, Block.BlueSlate)
    p.box(x - 3, y + 2, z - 3, x + 3, y + 2, z + 3, Block.BlackfrostIron)
    blade(p, x, y + 3, z, h, 3, side * 5, Block.Rimeglass)
    blade(p, x + side * 4, y, z - 2, h - 3, 2, side * 6, Block.Ice)
    blade(p, x - side * 3, y + 1, z + 1, Math.floor(h * .65), 2, -side * 3, Block.Rimeglass)
    p.cell(x, y + 3, z + 3, Block.FrostBeacon)
  }
}
