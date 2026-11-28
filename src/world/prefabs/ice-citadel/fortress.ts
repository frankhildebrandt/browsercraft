import { Block, Item } from '../../block-ids'
import { definePrefab } from '../island/prefab-design'
import type { IslandPrefab } from '../island/island-prefab'
import type { CitadelRidge } from './ridge'
import { galleries, stairBeacons } from './galleries'
import { ramparts } from './ramparts'
import { highKeep } from './keep'
import { arch, blade, drum, sentinel } from './spires'

function iceChapel(p: IslandPrefab, x: number, y: number, z: number, tall: number, library: boolean) {
  p.box(x - 9, y + 1, z - 14, x + 9, y + 2, z + 15, Block.Air)
  for (const side of [-1, 1]) {
    p.box(x + side * 10, y, z - 15, x + side * 10, y + 12, z + 15, Block.BlackfrostIron)
    for (const dz of [-9, 0, 9]) {
      p.box(x + side * 10, y + 4, z + dz - 1, x + side * 10, y + 10, z + dz + 1, Block.Rimeglass)
      if (library) p.box(x + side * 8, y + 1, z + dz, x + side * 8, y + 3, z + dz + 3, Block.Bookcase)
    }
    for (let i = 0; i <= 10; i++) p.box(x + side * (10 - i), y + 12 + i, z - 15, x + side * (10 - i), y + 13 + i, z + 15, Block.BlueSlate)
    blade(p, x + side * 10, y, z + 14, tall, 3, side * 3)
  }
  p.box(x - 10, y, z - 15, x + 10, y + 12, z - 15, Block.BlackfrostIron)
  p.box(x - 10, y, z - 15, x + 10, y, z + 15, Block.SlateAshlar)
  arch(p, x, y + 1, z + 15, 8, 8)
  p.cell(x, y + 3, z - 14, Block.FrostBeacon)
  p.treasure(x + 4, y + 1, z - 10, [{ id: library ? Item.SilverIngot : Item.FrostSloes, count: 3 }])
}

export function citadelDesign(ridge: CitadelRidge) {
  const { width, length, height, front, back } = ridge
  return definePrefab({
    lore: { stories: [
      'Als das Tor der Zitadelle zufror, trugen die Wachen Suppe über die Zinnen nach draußen. Das Seil schnitt so tief ins Eis, dass die Heimkehrer daran den verschütteten Eingang wiederfanden.',
    ] },
    id: 'blackfrost-citadel', family: 'summit-citadel', name: 'Schwarzreif-Zitadelle', site: 'mountain',
    landmark: true, fixedSite: true, trimOffset: 0, profile: { width, length, height, groundProbeReach: 2 },
  }, p => {
    const bays = p.appearance('Bastionen je Flanke', [5, 6, 7, 8])
    const library = p.appearance('Westflügel', ['Frostarchiv', 'Winterkapelle']) === 'Frostarchiv'
    const left = -width / 2, right = width / 2 - 1
    const wall = Math.floor(height * .13), road = Math.floor(width * .043)
    // The masonry follows the three climbs of the mountain rather than bridging over the saddle.
    for (let z = back; z <= front; z++) {
      const y = ridge.grade(z)
      const stair = z === front || y > ridge.grade(z + 1)
      if (z >= ridge.keep) {
        p.box(-road, y + 1, z, road, y + 2, z, Block.Air)
        p.box(-road, y, z, road, y, z, stair ? Block.SlateAshlarStairs + (p.rotation + 2) % 4 : Block.BlueSlate)
        for (const s of [-1, 1]) p.cell(s * (road - 1), y, z, stair ? Block.SlateAshlarStairs + (p.rotation + 2) % 4 : Block.RimeveinPillar)
      }
      for (const x of [left + 3, right - 3]) {
        p.box(x, y, z, x, y + wall, z, Block.BlackfrostIron)
        p.cell(x, y + wall, z, Block.BlueSlate)
      }
    }
    for (const end of [front, back]) {
      const y = ridge.grade(end)
      for (const x of [left, right]) {
        p.box(x, y, end, Math.sign(x) * (road + 5), y + wall, end, Block.BlackfrostIron)
        p.box(x, y + wall, end, Math.sign(x) * (road + 5), y + wall, end, Block.BlueSlate)
      }
      for (let x = left + 12; x <= right - 8; x += 18) {
        if (Math.abs(x) < road + 12) continue
        blade(p, x, y, end + (end === front ? -3 : 3), wall + 12, 3, Math.sign(x) * 2)
      }
      arch(p, 0, y, end + (end === front ? -2 : 2), road + 3, wall - 5)
    }
    for (const s of [-1, 1]) {
      const x = s < 0 ? left + 9 : right - 9
      for (let z = back + 21; z < front - 12; z += 16) {
        const y = ridge.grade(z)
        blade(p, x + s * 5, y, z, wall + 9, 3, -s * 2)
        p.box(x + s * 5, y + 5, z + 2, x + s * 5, y + wall - 3, z + 2, Block.BlueSlate)
      }
      for (let i = 0; i < bays; i++) {
        const z = Math.round(back + 10 + i * (length - 21) / (bays - 1)), y = ridge.grade(z)
        drum(p, x, z, y, 8, wall + 3, Block.BlackfrostIron)
        blade(p, x, y + wall + 3, z, wall + 6, 6, -s * 3)
        p.cell(x - s * 8, y + wall - 3, z, Block.FrostBeacon)
      }
      for (const f of [.30, .80]) {
        const z = back + Math.floor(length * f), y = ridge.grade(z)
        const x = s * Math.floor(width * .29)
        iceChapel(p, x, y, z, wall + 12, s < 0 ? library : !library)
        for (let xx = 0; xx <= Math.abs(x); xx++) p.cell(s * xx, ridge.grade(z + 16), z + 16, Block.SlateAshlar)
      }
    }
    for (const f of [.89, .57]) {
      const z = back + Math.floor(length * f), y = ridge.grade(z)
      for (const s of [-1, 1]) sentinel(p, s * (road + 12), y, z, wall + 23)
      arch(p, 0, y, z, road + 3, wall - 2)
    }
    galleries(p, ridge)
    stairBeacons(p, ridge)
    ramparts(p, ridge)
    highKeep(p, ridge)
    p.access(0, front + 1)
    p.describe('Breite', width)
    p.describe('Länge', length)
    p.describe('Höhe', height)
  })
}
