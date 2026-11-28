import { Block, Item } from '../../block-ids'
import type { IslandPrefab } from '../island/island-prefab'
import type { PrefabBuilder } from '../island/prefab-builder'
import { arch, blade, drum } from './spires'
import type { CitadelRidge } from './ridge'

function crown(p: PrefabBuilder, x: number, z: number, y: number, r: number, h: number, tip = 2) {
  const tiers = 6
  for (let i = 0; i < tiers; i++) {
    const bottom = Math.floor(h * i / tiers), top = Math.floor(h * (i + 1) / tiers)
    const radius = r - Math.floor((r - tip) * i / (tiers - 1))
    drum(p, x, z, y + bottom, radius, top - bottom, Block.BlackfrostIron)
    const previous = i === 0 ? r : r - Math.floor((r - tip) * (i - 1) / (tiers - 1))
    for (let lip = radius; lip <= previous + 1; lip++) drum(p, x, z, y + bottom, lip, 1, Block.BlueSlate)
    if (i === tiers - 1) for (let cap = 0; cap <= tip; cap++) drum(p, x, z, y + top - 1, cap, 1, Block.BlackfrostIron)
  }
}

function frozenThrone(p: IslandPrefab, y: number, z: number) {
  for (let i = 0; i < 10; i++) {
    p.box(-9, y, z + 10 - i, 9, y + i, z + 10 - i, Block.SnowyGranite)
    p.box(-5, y + i, z + 10 - i, 5, y + i, z + 10 - i, Block.SlateAshlarStairs + (p.rotation + 2) % 4)
  }
  p.box(-9, y, z - 8, 9, y + 9, z, Block.BlueSlate)
  for (const side of [-1, 1]) {
    blade(p, side * 11, y, z + 6, 18, 4, side * 5, Block.Rimeglass)
    blade(p, side * 9, y + 9, z - 7, 21, 3, side * 5, Block.Rimeglass)
    p.box(side * 3, y + 10, z - 5, side * 3, y + 13, z - 2, Block.BlackfrostIron)
    p.cell(side * 8, y + 10, z - 1, Block.FrostBeacon)
  }
  p.box(-2, y + 10, z - 5, 2, y + 11, z - 2, Block.BlueSlate)
  p.box(-3, y + 12, z - 6, 3, y + 18, z - 5, Block.BlackfrostIron)
  p.box(0, y + 15, z - 4, 0, y + 19, z - 4, Block.Rimeglass)
  p.treasure(6, y + 10, z - 3, [{ id: Item.Sapphire, count: 2 }, { id: Block.FrostBeacon, count: 1 }])
}

export function highKeep(p: IslandPrefab, ridge: CitadelRidge) {
  const { keep: z, rise: y, height } = ridge
  const r = Math.floor(ridge.width * .14)
  const h = height - y - 1, nave = Math.floor(h * .38), top = Math.floor(h * .81)
  drum(p, 0, z, y, r, nave, Block.BlackfrostIron)
  // Corbel the shoulders inward around the high lantern, leaving the throne room clear below.
  let previous = r
  for (let i = 0; i < 6; i++) {
    const radius = r - Math.floor(r * .36 * i / 5)
    const level = y + nave + i * 2
    drum(p, 0, z, level, radius, 2, Block.BlueSlate)
    for (let lip = radius; lip <= previous; lip++) drum(p, 0, z, level, lip, 1, Block.BlueSlate)
    previous = radius
  }
  const upper = Math.floor(r * .64)
  crown(p, 0, z, y + nave + 12, upper, top - nave - 12, Math.floor(upper * .60))
  for (const s of [-1, 1]) {
    blade(p, s * Math.floor(upper * .52), y + top - 9, z, h - top + 10, 4, -s * 4)
    for (const dz of [-1, 1]) {
      const x = s * (r + 6), zz = z + dz * Math.floor(r * .63)
      const sub = Math.floor(r * .31), sh = Math.floor(nave * .81)
      drum(p, x, zz, y, sub, sh, Block.BlackfrostIron)
      crown(p, x, zz, y + sh, sub, Math.floor(h * .27))
      blade(p, x, y + sh + Math.floor(h * .27), zz, Math.floor(h * .19), 3, s * 5)
    }
    for (const x of [Math.floor(r * .52), Math.floor(r * .76)]) {
      blade(p, s * x, y, z + r - 6, nave + 15, 5, s * 3)
    }
    for (const dz of [-.45, 0, .45]) {
      const zz = z + Math.floor(r * dz)
      p.box(s * r, y + 7, zz - 1, s * r, y + nave - 4, zz + 1, Block.Rimeglass)
    }
  }
  for (const side of [-1, 1]) {
    const x = side * Math.floor(r * .49)
    p.box(x - 1, y + 8, z + r, x + 1, y + nave - 7, z + r, Block.Rimeglass)
    p.cell(x, y + nave - 5, z + r + 1, Block.FrostBeacon)
  }
  // Cluster the gate mouldings into successive pointed archivolts and continue their lines up the keep.
  for (const s of [-1, 1]) {
    for (let n = 0; n < 3; n++) {
      const x = s * (12 + 4 * n), spring = 17 + 4 * n
      p.box(x, y, z + r + 1, x + s, y + spring, z + r + 2, Block.BlueSlate)
      for (let i = 0; i <= Math.abs(x); i++) {
        const level = y + spring + i
        p.box(x - s * i, level, z + r + 1, x - s * i, level + 1, z + r + 1, Block.RimeveinPillar)
      }
    }
    for (const sideZ of [-1, 1]) {
      for (let n = 0; n < 4; n++) {
        const level = y + nave + 12, x = s * (3 + 4 * n)
        blade(p, x, level, z + sideZ * (upper - Math.max(0, n - 1) * 2), Math.floor(h * .23) - n * 2, 2, -s * 2)
      }
    }
  }
  const gate = z + r
  p.box(-9, y + 1, gate - 2, 9, y + 18, gate + 1, Block.Air)
  for (let i = 1; i <= 8; i++) p.box(i - 9, y + 18 + i, gate - 2, 9 - i, y + 18 + i, gate + 1, Block.Air)
  arch(p, 0, y, gate + 1, 10, 16)
  p.box(-11, y, z - 16, 11, y, gate + 2, Block.SlateAshlar)
  for (const side of [-1, 1]) {
    for (const offset of [-12, 5, 22]) {
      p.box(side * 13, y, z + offset, side * 13, y + 5, z + offset, Block.BlueSlate)
      p.cell(side * 13, y + 6, z + offset, Block.FrostBeacon)
    }
  }
  frozenThrone(p, y, z - 4)
  p.describe('Thronsaal Z', z)
}
