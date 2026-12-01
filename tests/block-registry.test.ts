import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { BlockType } from '../src/blocks/block-type'
import { blockRegistry } from '../src/blocks/catalog'
import birchDoor from '../src/blocks/definitions/doors/birch-door'
import stoneHalf from '../src/blocks/definitions/architecture/slab/stone-half'
import { BlockRegistry } from '../src/blocks/registry'
import { ItemCatalog } from '../src/items/catalog'
import { recipes } from '../src/items/recipes'
import { RecipeRegistry } from '../src/items/recipe-registry'

test('every authored block has its own module and appears once in the active registry', () => {
  const modules = import.meta.glob<BlockType>([
    '../src/blocks/definitions/**/*.ts', '!../src/blocks/definitions/**/catalog.ts',
    '!../src/blocks/definitions/architecture/course/course-forms.ts',
  ], { eager: true, import: 'default' })
  const definitions = Object.values(modules)
  expect(new Set(definitions).size).toBe(definitions.length)
  expect(definitions.length).toBe(blockRegistry.types.length)
  for (const [path, type] of Object.entries(modules)) {
    expect(type, path).toBeInstanceOf(BlockType)
    expect(blockRegistry.get(type.id), path).toBe(type)
  }
})

test('encoded states retain their canonical item and reserve their entire ID range', () => {
  const registry = new BlockRegistry([stoneHalf, birchDoor])
  expect(registry.creativeIds).toEqual([birchDoor.id, stoneHalf.id])
  expect(registry.get(stoneHalf.id + 2)).toMatchObject({ drop: stoneHalf.id, dropCount: 2, occludes: true })
  const openUpper = birchDoor.stateId(3, true, true)
  expect(registry.get(openUpper)).toMatchObject({
    drop: birchDoor.id, creative: false, box: [[0, 0, .86], [1, 1, 1]],
  })
  const collision = new BlockType(openUpper, 'Overlap', '#fff', 1)
  expect(() => new BlockRegistry([birchDoor, collision])).toThrow(/belegt/)
  expect(() => new BlockRegistry([collision, birchDoor])).toThrow(/belegt/)
})

test.each([-1, .5, 17, 80, 128, 65536])('rejects block ID %s before the world uses it', id => {
  expect(() => new BlockRegistry([new BlockType(id, 'Test', '#fff', 1)])).toThrow(RangeError)
})

test('rejects unchecked geometry returned by a secondary state factory', () => {
  class UncheckedStates extends BlockType {
    override get stateCount() { return 2 }

    override stateAt(offset: number): BlockType {
      if (offset === 0) return this
      const state = new BlockType(this.id + offset, 'Ungültiger Folgezustand', '#fff', 1)
      return Object.assign(state, { render: 'torch' })
    }
  }

  const type = new UncheckedStates(65000, 'Test', '#fff', 1)
  expect(() => new BlockRegistry([type])).toThrow(/Ungültiger Folgezustand.*65001.*torch.*mountedModel/)
})

test('items cannot shadow block states or other resources', () => {
  const registry = new BlockRegistry([stoneHalf])
  const resource = { name: 'Test', color: '#fff' }
  expect(() => new ItemCatalog(registry, [[stoneHalf.id + 1, resource]])).toThrow(/Block-ID/)
  expect(() => new ItemCatalog(registry, [[42, resource], [42, resource]])).toThrow(/Gegenstands-ID/)
})

test('the published protocol 30 recipe indices still perform the same transactions', () => {
  const published = recipes.slice(0, 443).map(({ result, ingredients, station }) => [
    result.id, result.count, ingredients.map(stack => [stack.id, stack.count]), station ?? null,
  ])
  const digest = createHash('sha256').update(JSON.stringify(published)).digest('hex')
  expect(digest).toBe('cd9ef13a04507027d94f838f335f159c49654df28f8d81758ced043866383f69')
})

test('adding a material or regrouping its recipe keeps already published slots stable', () => {
  const [boards, rods] = recipes
  const custom = { result: { id: 65000, count: 1 }, ingredients: [{ id: 3, count: 2 }] }
  const released = [boards, rods].map(RecipeRegistry.key)
  expect(new RecipeRegistry([custom, rods, boards], released).entries).toEqual([boards, rods, custom])
  expect(() => new RecipeRegistry([boards], released)).toThrow(/Rezeptplatz/)
  expect(() => new RecipeRegistry([boards, boards], [])).toThrow(/mehrfach/)
})
