import { expect, test, vi } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { Tile } from '../src/world/atlas-layout'
import { detailMesh } from '../src/world/mesh/details'
import { SurfaceBuffer } from '../src/world/mesh/surface-buffer'
import { seedHash } from '../src/world/noise'
import hut, { hutHalf } from '../src/world/prefabs/island/definitions/mountain/refuge/kleine-almhuette'
import trailHut from '../src/world/prefabs/island/definitions/mountain/wander-almhuette'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the alpine hut leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const hearths = new Set<string | number | undefined>()
  const porches = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(hut, [4, 70, 8], seedHash(`Kleine Almhütte ${seed}`),
      prefabPalette('klippen', hut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = hutHalf(Number(p.configuration.get('Breite')))
    const l = hutHalf(Number(p.configuration.get('Länge')))
    const hearth = p.configuration.get('Herd')
    const porch = p.configuration.get('Vordach')
    widths.add(w)
    lengths.add(l)
    roofs.add(p.configuration.get('Dach'))
    hearths.add(hearth)
    porches.add(porch)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(at(1 - w, 2, l)).toBe(Block.AlpineShutterWindow + p.rotation % 2)
    expect(at(1 - w, 1, l + 1)).toBe(Block.SplitFirewood + p.rotation % 2)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (hearth === 'Ecke') expect(at(1 - w, 1, 1 - l)).toBe(Block.Campfire)
    if (hearth === 'Ohne') expect(at(1 - w, 1, 1 - l)).toBe(Block.WoodenSeat)
    if (porch === 'Balken') expect(at(w, 2, l + 1)).toBe(Block.Boards)
    if (porch === 'Ohne') expect(at(w, 2, l + 1)).not.toBe(Block.Boards)
    expect(at(w - 1, 1, 1)).toBe(Block.HayBale)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.AmberApricots }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(roofs.size).toBe(3)
  expect(hearths.size).toBe(2)
  expect(porches.size).toBe(2)
  expect(seals.size).toBe(2)
})

test('all three hiking-hut rooflines keep their silhouette and doorway through every rotation', () => {
  const styles = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) for (let rotation = 0; rotation < 4; rotation++) {
    const p = new IslandPrefab(trailHut, [2, 70, 5], seedHash(`Alp Soll ${seed}`),
      prefabPalette('alpen', trailHut, 0), () => 70, undefined, rotation)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const top = (x: number, z: number) => {
      for (let y = p.topY - p.y; y >= 0; y--) if (at(x, y, z)) return y
      return -1
    }
    const form = p.configuration.get('Bauform')
    styles.add(form)
    if (form === 'Traufhütte') expect(top(-3, 0)).toBeGreaterThan(top(0, 3))
    if (form === 'Giebelstube') expect(top(0, 3)).toBeGreaterThan(top(-3, 0))
    if (form === 'Giebelschopf') {
      expect(top(0, 3)).toBeLessThan(top(0, 0))
      expect(top(-3, 0)).toBeLessThan(top(0, 0))
    }
    // The branch ends at z=3 and the pathfinder samples this seven-by-seven footprint.
    expect([p.maxX - p.minX, p.maxZ - p.minZ]).toEqual([6, 6])
    for (let z = -1; z <= 3; z++) {
      expect(blocks[at(0, 0, z)!].solid).toBe(true)
      expect([at(0, 1, z), at(0, 2, z)]).toEqual([Block.Air, Block.Air])
    }
    expect(at(0, 3, 3)).toBe(Block.Air)
    expect(at(-1, 1, 3)).toBe(Block.SplitFirewood + rotation % 2)
    expect(at(1, 2, 2)).toBe(Block.AlpineShutterWindow + rotation % 2)
    expect(at(2, 2, 0)).toBe(Block.AlpineShutterWindow + (rotation + 1) % 2)
  }
  expect(styles).toEqual(new Set(['Traufhütte', 'Giebelstube', 'Giebelschopf']))
})

test('the firewood mesh turns the end grain with the stacked billets', () => {
  for (const facing of [0, 1]) {
    const land = new SurfaceBuffer()
    const faces = vi.spyOn(land, 'face')
    detailMesh(land, new SurfaceBuffer(), [0, 0, 0], 0, Block.SplitFirewood + facing, () => Block.Air)
    expect(faces.mock.calls.length).toBeGreaterThan(6)
    for (const [, , normal, tile] of faces.mock.calls) {
      expect(tile).toBe(normal[facing ? 0 : 2] ? Tile.Rings : Tile.Bark)
    }
  }
})
