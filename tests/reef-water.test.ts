import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { AREA, columnIndex, SIZE } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { floodedReefOrnament } from '../src/world/reef-water'

const arch = (x: number, y: number, z: number) =>
  x === 0 && z === 0 && y === 1 ? Block.Travertine : Block.Water

test('water fills small fittings and a recessed coral shelf below a stone lintel', () => {
  for (const id of [Block.GlowMoss, Block.DryingNet, Block.AnchorChain, Block.FanCoral, Block.PearlShell, Block.OakGate + 2, Block.SlateRoof]) {
    expect(floodedReefOrnament(id, arch, 0, 0, 0), String(id)).toBe(true)
  }
  expect(floodedReefOrnament(Block.Travertine, arch, 0, 0, 0)).toBe(false)
})

test('the waterline, air pockets and cabin windows stay dry', () => {
  const shoreline = (_x: number, y: number) => y > 0 ? Block.Air : Block.Water
  const ceiling = (_x: number, y: number) => y < 0 ? Block.Air : Block.Water
  const cabin = (x: number, y: number, z: number) => x > 0 ? Block.Air : arch(x, y, z)
  expect(floodedReefOrnament(Block.GlowMoss, shoreline, 0, 0, 0)).toBe(false)
  expect(floodedReefOrnament(Block.StoneHalf, ceiling, 0, 0, 0)).toBe(false)
  expect(floodedReefOrnament(Block.OakGate, cabin, 0, 0, 0)).toBe(false)
  expect(floodedReefOrnament(Block.GlowMoss, () => Block.Air, 0, 0, 0)).toBe(false)
  expect(floodedReefOrnament(Block.OakWindow, arch, 0, 0, 0)).toBe(false)
})

test('no extra water faces are drawn around moss or coral beneath the arch', () => {
  const filled = new Uint16Array(AREA * SIZE).fill(Block.Water)
  filled[columnIndex(6, 8, 6)] = Block.Travertine
  const waterFaces = () => meshColumn(filled, [])[0].water?.indices.length
  const baseline = waterFaces()
  expect(baseline).toBeGreaterThan(0)
  for (const id of [Block.GlowMoss, Block.FanCoral, Block.OakGate]) {
    filled[columnIndex(6, 7, 6)] = id
    expect(waterFaces()).toBe(baseline)
  }
})
