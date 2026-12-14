import { expect, test } from 'vitest'
import { BlockType, type BlockOptions } from '../src/blocks/block-type'
import { blockRegistry } from '../src/blocks/catalog'
import oakRoof from '../src/blocks/definitions/architecture/roof/oak-roof'
import { campfireLight } from '../src/blocks/definitions/basic/campfire'
import chest from '../src/blocks/definitions/basic/chest'
import { glowLight } from '../src/blocks/definitions/basic/glow'
import { torchLight, torchShape } from '../src/blocks/definitions/basic/torch'
import { lanternLight } from '../src/blocks/definitions/decoration/light/copper-lantern'
import paperLantern from '../src/blocks/definitions/decoration/light/paper-lantern'
import cliffFennel from '../src/blocks/definitions/forage/cliff-fennel'
import { ArchitecturalBlock, type ArchitectureForm } from '../src/blocks/families/architectural-block'
import { unitBox } from '../src/blocks/geometry'
import { BlockRegistry } from '../src/blocks/registry'
import { Block, WALL_TORCH_BASE, WOOD_ID_STRIDE } from '../src/world/block-ids'
import { maple, otherWoods, woods } from '../src/world/wood-species'

test('a torch without its mount model fails when the block is constructed', () => {
  const unchecked = { render: 'torch' } as BlockOptions

  expect(() => new BlockType(65000, 'Testfackel', '#fff', 1, unchecked))
    .toThrow(/Testfackel.*65000.*torch.*mountedModel/)
})

test.each(['forage', 'tree-sprite'])('a %s sprite without bounds fails when the block is constructed', render => {
  const unchecked = { render } as BlockOptions

  expect(() => new BlockType(65000, 'Testsprite', '#fff', 1, unchecked))
    .toThrow(new RegExp(`Testsprite.*65000.*${render}.*sprite.*box`))
})

test.each([
  [{ render: 'forage', sprite: [[.5, 0, .5], [.5, 0, .5]] }, /sprite.*box/],
  [{ render: 'furniture' }, /box.*parts/],
  [{ render: 'furniture', parts: [] }, /box.*parts/],
  [{ render: 'architecture' }, /design/],
])('rejects incomplete geometry in %j', (options, requirement) => {
  expect(() => new BlockType(65000, 'Testblock', '#fff', 1, options as BlockOptions))
    .toThrow(requirement)
})

test.each([
  [{ kind: 'stairs' }, /design\.boxes/],
  [{ kind: 'roof' }, /design\.slope/],
  [{ kind: 'window', boxes: () => [] }, /design\.glass/],
])('rejects incomplete architecture profiles for %j', (profile, requirement) => {
  const design = { ...profile, states: 1, output: 1, suffix: 'test' } as ArchitectureForm
  expect(() => new ArchitecturalBlock(65000, 'Bauform', '#fff', design, 1)).toThrow(requirement)
})

test('secondary states can override block properties and keep the original sprite bounds', () => {
  class SpriteStates extends BlockType {
    override get stateCount() { return 2 }
    override stateAt(offset: number): BlockType {
      return offset === 0 ? this : this.secondaryState(offset, { occludes: true })
    }
  }

  const sprite = new SpriteStates(65000, 'Sprite', '#fff', 1, { render: 'forage', sprite: unitBox, occludes: false })
  expect(new BlockRegistry([sprite]).get(65001)).toMatchObject({
    render: 'forage', sprite: unitBox, occludes: true, drop: 65000, creative: false,
  })
})

test.each(woods)('$name torches retain their mount model, light and encoded wall states', wood => {
  const materialOffset = wood.index * WOOD_ID_STRIDE
  const torchId = Block.Torch + materialOffset
  const torch = blockRegistry.get(torchId)
  expect(torch).toMatchObject({ id: torchId, stateCount: 5, light: torchLight, mountedModel: torchShape })
  expect(torch?.mountedModel?.().bounds).toHaveLength(3)

  for (const direction of [0, 1, 2, 3]) {
    const id = WALL_TORCH_BASE + materialOffset + direction
    const state = blockRegistry.get(id)
    expect(state).toMatchObject({ id, render: 'torch', drop: torchId, creative: false, light: torchLight, mountedModel: torchShape })
    expect(state?.mountedModel?.(direction).bounds).toHaveLength(5)
  }
})

test.each(otherWoods)('$name chest, campfire and lantern retain their geometry and light', wood => {
  const materialOffset = wood.index * WOOD_ID_STRIDE
  const chestId = Block.Chest + materialOffset
  expect(blockRegistry.get(chestId)).toMatchObject({
    id: chestId, drop: chestId, render: 'furniture', box: [[.065, 0, .065], [.935, .84, .935]], textures: chest.textures,
  })
  expect(blockRegistry.get(Block.Campfire + materialOffset)).toMatchObject({ render: 'campfire', litLight: campfireLight })
  expect(blockRegistry.get(Block.Glow + materialOffset)).toMatchObject({ render: 'opaque', light: glowLight })
  expect(blockRegistry.get(Block.PaperLantern + materialOffset)).toMatchObject({
    render: 'furniture', box: [[.22, 0, .22], [.78, .77, .78]], parts: paperLantern.parts, light: lanternLight,
  })
})

test('saplings and litter retain the bounds and drops of their encoded sprite states', () => {
  expect(blockRegistry.get(cliffFennel.id)).toMatchObject({ render: 'forage', sprite: [[.08, 0, .08], [.92, .86, .92]] })
  expect(blockRegistry.get(12000)).toMatchObject({ render: 'tree-sprite', box: [[.27, 0, .27], [.73, .34, .73]] })
  expect(blockRegistry.get(12002)).toMatchObject({
    render: 'tree-sprite', box: [[.13, 0, .13], [.87, .86, .87]], drop: 12000, creative: false,
  })
  expect(blockRegistry.get(12003)).toMatchObject({
    render: 'tree-sprite', box: [[.19, 0, .19], [.81, .32, .81]], drop: Block.Leaves, dropCount: 1, floats: true,
  })
})

test('a roof material variant shares the same slope in every encoded direction', () => {
  const id = Block.OakRoof + maple.index * WOOD_ID_STRIDE
  const roof = blockRegistry.get(id)
  expect(roof).toBeInstanceOf(ArchitecturalBlock)
  expect(roof).toMatchObject({ stateCount: 4, finish: maple.boards })
  for (const offset of [0, 1, 2, 3]) {
    const state = blockRegistry.get(id + offset)
    expect(state).toMatchObject({ render: 'architecture', drop: id, creative: offset === 0 })
    expect(state?.design).toBe(oakRoof.design)
  }
})
