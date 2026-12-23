import type { Sprite } from 'three'
import { Vector3 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { NpcRoster } from '../src/game/npcs/npc-roster'
import type { NpcCard } from '../src/game/npcs/npc-wire'
import { NpcFigures } from '../src/render/npc-figures'

/** A drawing surface that accepts every call and measures every text as one wide. */
const surface = () => new Proxy({}, { get: (_, name) => name === 'measureText' ? () => ({ width: 1 }) : () => surface(), set: () => true })

beforeEach(() => { vi.stubGlobal('document', { createElement: () => ({ getContext: surface }) }) })
afterEach(() => { vi.unstubAllGlobals() })

test('names and quest marks over villagers make room for a fight and come back after it', () => {
  const roster = new NpcRoster(), figures = new NpcFigures(), eye = new Vector3(0, 1.6, 5)
  roster.apply({ enter: [{ id: 3, name: 'Greta', role: 'harbormaster', avatar: 'ww5-00' as NpcCard['avatar'] }], poses: [[3, 0, 0, 0, 0, 0]] })
  figures.sync(roster.figures)
  figures.mark(new Map([[3, 'available']]))
  const signs = (hushed: boolean) => {
    figures.hushed = hushed
    for (let step = 0; step < 60; step++) figures.update(.05, eye)
    const seen: string[] = []
    figures.object.traverseVisible(node => { if ((node as Sprite).isSprite) seen.push(node.userData.mark ?? 'name') })
    return seen.sort()
  }
  expect(signs(false)).toEqual(['available', 'name'])
  expect(signs(true)).toEqual([])
  // The villager the player looks at still tells its name.
  figures.focus(3)
  expect(signs(true)).toEqual(['name'])
  figures.focus()
  expect(signs(false)).toEqual(['available', 'name'])
})
