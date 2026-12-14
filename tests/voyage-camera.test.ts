import { expect, test } from 'vitest'
import { islandFocus } from '../src/game/voyage-camera'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'

test('the arrival camera falls back to the pier when the horizon is all water', () => {
  const terrain = new Terrain('empty horizon', undefined, 256)
  terrain.surface = () => WATERLINE
  expect(islandFocus(terrain, [.5, WATERLINE, 91.8])).toEqual([0, WATERLINE + 6, 91.8 - 32])
})

test('a narrow summit near the pier is found and centered even when the coarse scan misses it', () => {
  const terrain = new Terrain('one rock', undefined, 256)
  terrain.surface = (x, z) => Math.abs(x - 1) < 2 && Math.abs(z + 1) < 2
    ? 48 - Math.abs(x - 1) - Math.abs(z + 1) : WATERLINE
  expect(islandFocus(terrain, [.5, WATERLINE, 32.8])).toEqual([1.5, 49, -.5])
})
